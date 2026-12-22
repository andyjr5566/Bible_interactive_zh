import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { isMain, REPO_ROOT, SITE, writeJson } from './lib.mjs';

const OUTPUT = resolve(SITE, 'src/data/places.json');
const SPEC = resolve(SITE, 'spec/places.yaml');
const GEOMETRY = resolve(REPO_ROOT, 'sites/約書亞記/拈鬮分地/src/data/geometry-v1.json');
const OPENBIBLE = resolve(REPO_ROOT, 'materials/maps/openbible/ancient.jsonl');
const EARTH_RADIUS_KM = 6371.0088;

const roundCoordinate = (value) => Math.round(Number(value) * 100_000) / 100_000;

function distanceKm(a, b) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const lat1 = radians(a.lat);
  const lat2 = radians(b.lat);
  const deltaLat = lat2 - lat1;
  const deltaLon = radians(b.lon - a.lon);
  const h = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function readOpenBible(file) {
  const records = new Map();
  for (const [index, line] of readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const record = JSON.parse(line);
    if (records.has(record.id)) throw new Error(`OpenBible 第 ${index + 1} 行重複古地名代號 ${record.id}`);
    records.set(record.id, record);
  }
  return records;
}

function candidateCoordinates(record) {
  const extra = JSON.parse(record.extra || '{}');
  return (extra.associations ?? []).map((association) => {
    const resolution = (record.identifications ?? [])
      .flatMap((identification) => identification.resolutions ?? [])
      .find((item) => item.modern_basis_id === association.modern_id && item.lonlat);
    if (!resolution) return { ...association, coordinates: null };
    const coordinates = resolution.lonlat.split(',').map(Number);
    if (coordinates.length !== 2 || coordinates.some((value) => !Number.isFinite(value))) {
      throw new Error(`OpenBible ${record.id}/${association.modern_id} 座標格式錯誤：${resolution.lonlat}`);
    }
    return {
      ...association,
      coordinates: { lon: roundCoordinate(coordinates[0]), lat: roundCoordinate(coordinates[1]) },
    };
  });
}

function candidateList(candidates) {
  if (!candidates.length) return '（沒有候選）';
  return candidates.map(({ modern_id, name, score }) => `${modern_id} ${name}（${score}）`).join('、');
}

function openBiblePlace(specPlace, record) {
  if (!record) throw new Error(`${specPlace.id} 找不到 OpenBible 古地名 ${specPlace.ob}`);
  const candidates = candidateCoordinates(record);
  const requestedPick = specPlace.pick;
  const selected = requestedPick
    ? candidates.find((candidate) => candidate.modern_id === requestedPick)
    : [...candidates].sort((a, b) => Number(b.score ?? 0) - Number(a.score ?? 0))[0];
  if (!selected?.coordinates) {
    throw new Error(`${specPlace.id} 無法採用候選 ${requestedPick ?? '最高分'}；可用候選：${candidateList(candidates)}`);
  }
  return { selected, candidates };
}

function spreadFor(specPlace, chosen, candidates) {
  if (specPlace.mode !== 'area') return 0;
  if (!specPlace.ob) return 6;
  const highest = Math.max(...candidates.map(({ score }) => Number(score) || 0));
  const credible = candidates.filter(({ score, coordinates }) =>
    coordinates && Number(score) > 0 && Number(score) >= highest * 0.35);
  const maxDistance = credible.reduce((maximum, candidate) =>
    Math.max(maximum, distanceKm(chosen, candidate.coordinates)), 0);
  return Math.max(4, Math.round(maxDistance * 10) / 10);
}

export function buildPlaces({ specFile = SPEC, geometryFile = GEOMETRY, openBibleFile = OPENBIBLE } = {}) {
  const { places: sourcePlaces } = parse(readFileSync(specFile, 'utf8'));
  if (!Array.isArray(sourcePlaces)) throw new Error('spec/places.yaml 缺少 places 清單');
  const joshua = JSON.parse(readFileSync(geometryFile, 'utf8'));
  const needsOpenBible = sourcePlaces.some((place) => place.ob);
  if (needsOpenBible && !existsSync(openBibleFile)) return null;
  const openBible = needsOpenBible ? readOpenBible(openBibleFile) : new Map();
  const output = {};

  for (const place of sourcePlaces) {
    if (Object.hasOwn(output, place.id)) throw new Error(`地點代號重複：${place.id}`);
    let coordinates;
    let source;
    let spreadKm = 0;
    if (place.joshua) {
      const adopted = joshua.places?.[place.joshua];
      if (!adopted || !Number.isFinite(adopted.lon) || !Number.isFinite(adopted.lat)) {
        throw new Error(`${place.id} 找不到約書亞地圖座標：${place.joshua}`);
      }
      coordinates = { lon: roundCoordinate(adopted.lon), lat: roundCoordinate(adopted.lat) };
      source = { kind: 'joshua', id: place.joshua };
      spreadKm = place.mode === 'area' ? 6 : 0;
    } else if (place.ob) {
      const { selected, candidates } = openBiblePlace(place, openBible.get(place.ob));
      coordinates = selected.coordinates;
      source = { kind: 'openbible', id: place.ob, pick: selected.modern_id };
      spreadKm = spreadFor(place, coordinates, candidates);
    } else if (Array.isArray(place.at) && place.at.length === 2) {
      coordinates = { lon: roundCoordinate(place.at[0]), lat: roundCoordinate(place.at[1]) };
      source = { kind: 'ruling' };
      spreadKm = place.mode === 'area' ? 6 : 0;
    } else {
      throw new Error(`${place.id} 沒有 joshua、ob 或 at 座標來源`);
    }
    output[place.id] = {
      id: place.id,
      name: place.name,
      kind: place.kind,
      refs: place.refs,
      mode: place.mode,
      ...coordinates,
      spreadKm,
      ...(place.note ? { note: place.note } : {}),
      source,
    };
  }
  return output;
}

if (isMain(import.meta.url)) {
  if (!existsSync(OPENBIBLE)) {
    console.log('OpenBible 地圖資料不存在，沿用已提交的 places.json。');
  } else {
    const places = buildPlaces();
    writeJson(OUTPUT, places);
    console.log(`places.json：${Object.keys(places).length} 個地點`);
  }
}


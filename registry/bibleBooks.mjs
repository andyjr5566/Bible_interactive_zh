import data from "./bible-books.json" with { type: "json" };
export const BOOK_GROUPS = data.groups;
export const BIBLE_BOOKS = data.books;
export function folderName(book) {
    return String(book.num).padStart(2, "0") + " " + book.name;
}
export function folderSlug(book) {
    return String(book.num).padStart(2, "0") + "-" + book.name;
}
export function groupBooks(testament) {
    return BOOK_GROUPS.filter((group)=>testament === undefined || group.testament === testament).map((group)=>({
            group,
            books: BIBLE_BOOKS.filter((book)=>book.group === group.id)
        }));
}
function decodePath(value) {
    const path = value.trim().split(/[?#]/, 1)[0];
    try {
        return decodeURIComponent(path);
    } catch  {
        return path;
    }
}
export function canonicalSlugPath(value) {
    return decodePath(value).replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").replace(/\.html$/i, "").replace(/[\s]+/g, "-");
}
export function bookByFolderSlug(s) {
    const canonical = canonicalSlugPath(s);
    const folder = canonical.split("/").at(-1);
    return BIBLE_BOOKS.find((book)=>folderSlug(book) === folder);
}

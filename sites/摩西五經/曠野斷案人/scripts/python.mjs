// Python 在 Windows 叫 python，在 Linux 和 macOS 多半只有 python3。
import { execFileSync } from 'node:child_process'
export const PYTHON = process.platform === 'win32' ? 'python' : 'python3'
export const python = args => execFileSync(PYTHON, args, { stdio: 'inherit' })

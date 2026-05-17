const fs = require('fs')
const path = require('path')

const webRoot = path.resolve(__dirname, '..')
const androidAssetsRoot = path.resolve(webRoot, '..', 'android-app', 'app', 'src', 'main', 'assets', 'www')

const includeFiles = fs.readdirSync(webRoot).filter((name) => {
  return /\.(html|doc|md|apk)$/i.test(name)
})

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

function copyRecursive(src, dest) {
  const stat = fs.statSync(src)
  if (stat.isDirectory()) {
    ensureDir(dest)
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry))
    }
    return
  }
  ensureDir(path.dirname(dest))
  fs.copyFileSync(src, dest)
}

ensureDir(androidAssetsRoot)

for (const file of includeFiles) {
  copyRecursive(path.join(webRoot, file), path.join(androidAssetsRoot, file))
}

const jsDir = path.join(webRoot, 'js')
if (fs.existsSync(jsDir)) {
  copyRecursive(jsDir, path.join(androidAssetsRoot, 'js'))
}

console.log('Android assets synced to', androidAssetsRoot)

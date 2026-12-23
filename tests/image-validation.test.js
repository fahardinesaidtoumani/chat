const assert = require('node:assert/strict')
const test = require('node:test')

const { detectImageFormat } = require('../src/lib/image-validation')

test('accepts supported raster formats only when MIME and signature match', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const jpeg = Buffer.from([0xff, 0xd8, 0xff])
  const gif = Buffer.from('GIF89a')
  const webp = Buffer.from('RIFFxxxxWEBP')

  assert.deepEqual(detectImageFormat(png, 'image/png'), { extension: 'png', mimeType: 'image/png' })
  assert.deepEqual(detectImageFormat(jpeg, 'image/jpeg'), { extension: 'jpg', mimeType: 'image/jpeg' })
  assert.deepEqual(detectImageFormat(gif, 'image/gif'), { extension: 'gif', mimeType: 'image/gif' })
  assert.deepEqual(detectImageFormat(webp, 'image/webp'), { extension: 'webp', mimeType: 'image/webp' })
  assert.equal(detectImageFormat(png, 'image/svg+xml'), null)
  assert.equal(detectImageFormat(png, 'image/jpeg'), null)
  assert.equal(detectImageFormat(Buffer.from('<svg></svg>'), 'image/svg+xml'), null)
})

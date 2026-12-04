import DOMPurify from 'dompurify'

const FORBIDDEN_TAGS = [
  'script',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'textarea',
  'select',
  'button',
  'meta',
  'base',
  'link',
  'svg',
  'math',
  'style',
  'audio',
  'video',
  'source',
  'track',
]

const URL_ATTRIBUTES = new Set([
  'href',
  'src',
  'srcset',
  'xlink:href',
  'action',
  'formaction',
  'poster',
  'background',
])

function isUnsafeUrl(value) {
  const normalized = String(value || '')
    .replace(/[\u0000-\u001F\u007F\s]+/g, '')
    .toLowerCase()
  return (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html')
  )
}

function isRemoteUrl(value) {
  return /^(https?:)?\/\//i.test(String(value || '').trim())
}

function sanitizeRemoteSrcset(srcset) {
  return String(srcset || '')
    .split(',')
    .map((candidate) => candidate.trim())
    .filter((candidate) => {
      const url = candidate.split(/\s+/, 1)[0]
      return isRemoteUrl(url) && !isUnsafeUrl(url)
    })
    .join(', ')
}

function processRemoteAttribute(element, attributeName, allowRemoteImages) {
  const inertName = `data-mailpulse-remote-${attributeName}`
  const value = element.getAttribute(attributeName)
  if (value && isRemoteUrl(value)) {
    if (allowRemoteImages) {
      if (!isUnsafeUrl(value)) element.setAttribute(attributeName, value)
      element.removeAttribute(inertName)
    } else {
      element.setAttribute(inertName, value)
      element.removeAttribute(attributeName)
    }
    return
  }

  const inertValue = element.getAttribute(inertName)
  if (allowRemoteImages && inertValue && !isUnsafeUrl(inertValue)) {
    element.setAttribute(attributeName, inertValue)
    element.removeAttribute(inertName)
  }
}

/**
 * Sanitize email HTML and keep remote image URLs inert until the user opts in.
 */
export function sanitizeEmailHtml(rawHtml, { allowRemoteImages = false } = {}) {
  if (!rawHtml || typeof DOMParser === 'undefined') return ''

  const cleanHtml = DOMPurify.sanitize(String(rawHtml), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: FORBIDDEN_TAGS,
    FORBID_ATTR: ['srcdoc', 'style'],
    RETURN_TRUSTED_TYPE: false,
  })
  const doc = new DOMParser().parseFromString(cleanHtml, 'text/html')

  doc.querySelectorAll('*').forEach((element) => {
    for (const attr of Array.from(element.attributes)) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on') || name === 'srcdoc' || name.startsWith('data-mailpulse-remote-')) {
        element.removeAttribute(attr.name)
      } else if (URL_ATTRIBUTES.has(name) && isUnsafeUrl(attr.value)) {
        element.removeAttribute(attr.name)
      }
    }

    for (const attributeName of ['src', 'srcset', 'poster', 'background']) {
      if (attributeName === 'srcset') {
        const srcset = element.getAttribute('srcset')
        if (srcset && /(?:https?:)?\/\//i.test(srcset)) {
          const safeSrcset = sanitizeRemoteSrcset(srcset)
          if (safeSrcset) {
            if (allowRemoteImages) {
              element.setAttribute('srcset', safeSrcset)
            } else {
              element.setAttribute('data-mailpulse-remote-srcset', safeSrcset)
              element.removeAttribute('srcset')
            }
          } else {
            element.removeAttribute('srcset')
          }
        }
      } else {
        processRemoteAttribute(element, attributeName, allowRemoteImages)
      }
    }

    if (allowRemoteImages) {
      const inertSrcset = element.getAttribute('data-mailpulse-remote-srcset')
      if (inertSrcset) {
        element.setAttribute('srcset', sanitizeRemoteSrcset(inertSrcset))
        element.removeAttribute('data-mailpulse-remote-srcset')
      }
    }

    if (element.tagName.toLowerCase() === 'a' && element.hasAttribute('href')) {
      element.setAttribute('target', '_blank')
      element.setAttribute('rel', 'noopener noreferrer')
    }
  })

  return doc.body ? doc.body.innerHTML : ''
}

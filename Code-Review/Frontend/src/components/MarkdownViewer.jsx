import { useState } from 'react'
import Markdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'

function extractText(node) {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join('')
  }
  if (node && typeof node === 'object' && node.props) {
    return extractText(node.props.children)
  }
  return ''
}

function CodeBlockPre({ children, ...props }) {
  const [copied, setCopied] = useState(false)

  const rawClassName = children?.props?.className || ''
  const langMatch = /language-([\w-]+)/.exec(rawClassName)
  const language = langMatch ? langMatch[1] : 'code'

  const handleCopy = async () => {
    const codeText = extractText(children).replace(/\n$/, '')
    try {
      await navigator.clipboard.writeText(codeText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  return (
    <div className="md-code-frame">
      <div className="md-code-toolbar">
        <span className="md-code-lang">{language}</span>
        <button
          type="button"
          className={`md-copy-btn ${copied ? 'is-copied' : ''}`}
          onClick={handleCopy}
        >
          {copied ? 'Copied' : 'Copy snippet'}
        </button>
      </div>
      <pre {...props}>{children}</pre>
    </div>
  )
}

export default function MarkdownViewer({ content }) {
  return (
    <div className="markdown-body">
      <Markdown
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre: CodeBlockPre,
        }}
      >
        {content}
      </Markdown>
    </div>
  )
}

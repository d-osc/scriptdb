import { CreateStyle } from '@elitjs/style'

// Application styles
const css = new CreateStyle()

// Global styles
css.add({
  // Root variables — dark theme defaults
  ':root': {
    fontFamily: 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif',
    lineHeight: 1.5,
    fontWeight: 400,
    color: 'rgba(255, 255, 255, 0.87)',
    backgroundColor: '#242424',
    fontSynthesis: 'none',
    textRendering: 'optimizeLegibility',
    WebkitFontSmoothing: 'antialiased',
    MozOsxFontSmoothing: 'grayscale',
    // Theme tokens
    '--bg-app': '#242424',
    '--bg-panel': '#1a1a1a',
    '--bg-panel-inset': '#2a2a2a',
    '--bg-editor': '#1e1e1e',
    '--bg-header': '#1a1a1a',
    '--bg-hover': '#2a2a2a',
    '--bg-editor-header': '#2d2d30',
    '--bg-tab': '#202124',
    '--bg-tab-hover': '#292a2d',
    '--bg-tab-active': '#1e1e1e',
    '--text-tab': 'rgba(255, 255, 255, 0.5)',
    '--text-tab-hover': 'rgba(255, 255, 255, 0.85)',
    '--text-tab-active': '#ffffff',
    '--border-subtle': '#333',
    '--border-strong': '#454545',
    '--text-primary': 'rgba(255, 255, 255, 0.87)',
    '--text-muted': 'rgba(255, 255, 255, 0.6)',
    '--text-faint': 'rgba(255, 255, 255, 0.4)',
    '--text-on-accent': '#ffffff',
    '--accent': '#007acc',
    '--accent-hover': '#1177bb',
    '--success': '#4caf50',
    '--success-hover': '#66bb6a',
    '--danger': '#f44336',
    '--danger-hover': '#da190b',
    '--warning': '#ff9800',
    '--bg-input': '#3c3c3c',
    '--bg-badge': '#2a2a2a',
    '--bg-overlay': 'rgba(0, 0, 0, 0.75)',
    '--shadow-modal': '0 8px 32px rgba(0, 0, 0, 0.4)',
    '--shadow-overlay': 'rgba(0, 0, 0, 0.5)',
    // Syntax highlight (tree view)
    '--syntax-text': '#d4d4d4',
    '--syntax-key': '#9cdcfe',
    '--syntax-string': '#ce9178',
    '--syntax-number': '#b5cea8',
    '--syntax-boolean': '#569cd6',
    '--syntax-null': '#569cd6',
    '--syntax-bracket': '#ffd700',
    '--syntax-preview': '#808080',
    '--syntax-prompt': '#4caf50'
  },

  // Light theme overrides
  '[data-theme="light"]': {
    color: 'rgba(0, 0, 0, 0.87)',
    backgroundColor: '#f8f9fa',
    '--bg-app': '#f8f9fa',
    '--bg-panel': '#ffffff',
    '--bg-panel-inset': '#f0f2f5',
    '--bg-editor': '#ffffff',
    '--bg-header': '#fbfbfb',
    '--bg-hover': '#eaecef',
    '--bg-editor-header': '#ececee',
    '--bg-tab': '#e8eaed',
    '--bg-tab-hover': '#dadce0',
    '--bg-tab-active': '#ffffff',
    '--text-tab': 'rgba(0, 0, 0, 0.55)',
    '--text-tab-hover': 'rgba(0, 0, 0, 0.85)',
    '--text-tab-active': '#000000',
    '--border-subtle': '#e0e2e6',
    '--border-strong': '#c4c7cc',
    '--text-primary': 'rgba(0, 0, 0, 0.87)',
    '--text-muted': 'rgba(0, 0, 0, 0.6)',
    '--text-faint': 'rgba(0, 0, 0, 0.4)',
    '--text-on-accent': '#ffffff',
    '--accent': '#0078d4',
    '--accent-hover': '#106ebe',
    '--success': '#107c10',
    '--success-hover': '#0e6e0e',
    '--danger': '#d13438',
    '--danger-hover': '#a4262c',
    '--warning': '#ca5010',
    '--bg-input': '#ffffff',
    '--bg-badge': '#f0f2f5',
    '--bg-overlay': 'rgba(0, 0, 0, 0.45)',
    '--shadow-modal': '0 8px 32px rgba(0, 0, 0, 0.12)',
    '--shadow-overlay': 'rgba(0, 0, 0, 0.25)',
    // Syntax highlight (light variant — VS Code Light+)
    '--syntax-text': '#1e1e1e',
    '--syntax-key': '#0451a5',
    '--syntax-string': '#a31515',
    '--syntax-number': '#098658',
    '--syntax-boolean': '#0000ff',
    '--syntax-null': '#0000ff',
    '--syntax-bracket': '#1e1e1e',
    '--syntax-preview': '#6a9955',
    '--syntax-prompt': '#107c10'
  },

  // Global reset
  '*': {
    margin: 0,
    padding: 0,
    boxSizing: 'border-box'
  },

  // HTML & Body
  'html, body': {
    margin: 0,
    padding: 0,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)'
  },

  'body': {
    display: 'flex',
    minWidth: '320px',
    minHeight: '100vh'
  },

  // Root container
  '#root': {
    width: '100%',
    height: '100vh',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    display: 'flex',
    flexDirection: 'column'
  },

  // Default button styles
  'button': {
    borderRadius: '8px',
    border: '1px solid transparent',
    padding: '0.6em 1.2em',
    fontSize: '1em',
    fontWeight: 500,
    fontFamily: 'inherit',
    backgroundColor: '#1a1a1a',
    cursor: 'pointer',
    transition: 'border-color 0.25s'
  },

  'button:hover': {
    borderColor: '#646cff'
  },

  'button:focus, button:focus-visible': {
    outline: '4px auto -webkit-focus-ring-color'
  },

  // Default input styles
  'input, textarea': {
    backgroundColor: '#1a1a1a',
    border: '1px solid #333',
    borderRadius: '4px',
    padding: '0.5em',
    color: 'rgba(255, 255, 255, 0.87)',
    fontFamily: 'inherit',
    fontSize: '1em'
  },

  'input:focus, textarea:focus': {
    outline: 'none',
    borderColor: '#646cff'
  }
})

css.add({
  '.app': {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    width: '100%',
    flex: 1,
    paddingBottom: '20px'
  },

  // Fix reactive span wrappers
  '#root > span, .app > span, .main-content > span, .editor-container > span, .sidebar > span, .header > span, .header-left > span, .header-right > span, .editor-header > span, .form-actions > span, .output-panel > span, .oauth-login-section > span, .oauth-provider-grid > span': {
    display: 'contents'
  },

  // Connection Modal
  '.modal-overlay': {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },

  '.connection-modal': {
    backgroundColor: 'var(--bg-panel)',
    borderRadius: '8px',
    padding: '2rem',
    maxWidth: '480px',
    width: '90%',
    boxShadow: 'var(--shadow-modal)',
    border: '1px solid var(--border-subtle)'
  },

  '.modal-header': {
    textAlign: 'center',
    marginBottom: '1.5rem'
  },

  '.modal-header h1': {
    fontSize: '1.5rem',
    marginBottom: '0.5rem',
    fontWeight: 500,
    color: 'var(--text-primary)'
  },

  '.modal-header p': {
    color: 'var(--text-muted)',
    fontSize: '0.875rem',
    margin: 0
  },

  '.connection-form': {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },

  '.form-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.375rem'
  },

  '.form-section label': {
    fontWeight: 400,
    fontSize: '0.813rem',
    color: 'var(--text-muted)'
  },

  '.form-section input[type="text"], .form-section input[type="password"], .form-section input[type="number"]': {
    padding: '0.5rem 0.75rem',
    fontSize: '0.875rem',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-strong)',
    color: 'var(--text-primary)',
    outline: 'none',
    transition: 'border-color 0.15s'
  },

  '.form-section select, .connection-type-select': {
    padding: '0.5rem 0.75rem',
    fontSize: '0.875rem',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-strong)',
    color: 'var(--text-primary)',
    outline: 'none',
    transition: 'border-color 0.15s',
    width: '100%',
    cursor: 'pointer'
  },

  '.form-section select:focus, .connection-type-select:focus': {
    borderColor: 'var(--accent)'
  },

  '.form-section input[type="text"]:focus, .form-section input[type="password"]:focus, .form-section input[type="number"]:focus': {
    borderColor: 'var(--accent)'
  },

  '.form-section input[type="text"]::placeholder, .form-section input[type="password"]::placeholder, .form-section input[type="number"]::placeholder': {
    color: 'var(--text-faint)'
  },

  '.form-section .checkbox-label': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
    fontWeight: 400,
    fontSize: '0.875rem',
    color: 'var(--text-primary)',
    userSelect: 'none'
  },

  '.form-section .checkbox-label input[type="checkbox"]': {
    width: '16px',
    height: '16px',
    cursor: 'pointer',
    accentColor: '#007acc'
  },

  '.form-row': {
    display: 'grid',
    gridTemplateColumns: '1fr 100px',
    gap: '0.75rem'
  },

  '.auth-fields': {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginTop: '0.25rem'
  },

  '.form-section .checkbox-label.disabled': {
    color: 'var(--text-faint)',
    cursor: 'not-allowed'
  },

  '.form-section .checkbox-label.disabled input[type="checkbox"]': {
    cursor: 'not-allowed'
  },

  '.oauth-login-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },

  '.oauth-divider': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: 'var(--text-faint)',
    fontSize: '10px',
    textTransform: 'uppercase',
    letterSpacing: '0.08em'
  },

  '.oauth-divider::before, .oauth-divider::after': {
    content: '""',
    flex: 1,
    height: '1px',
    backgroundColor: 'var(--border-subtle)'
  },

  '.oauth-provider-grid': {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '9px'
  },

  '.oauth-provider-btn': {
    minHeight: '40px',
    padding: '0 12px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    border: '1px solid var(--border-strong)',
    borderRadius: '7px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
    transition: 'border-color 150ms ease, background-color 150ms ease, transform 150ms ease'
  },

  '.oauth-provider-btn:hover:not(:disabled)': {
    borderColor: 'color-mix(in srgb, var(--accent) 55%, var(--border-strong))',
    backgroundColor: 'color-mix(in srgb, var(--accent) 7%, var(--bg-input))',
    transform: 'translateY(-1px)'
  },

  '.oauth-provider-btn:focus-visible': {
    outline: '2px solid color-mix(in srgb, var(--accent) 55%, transparent)',
    outlineOffset: '2px'
  },

  '.oauth-provider-btn:disabled': {
    opacity: 0.48,
    cursor: 'not-allowed'
  },

  '.oauth-provider-icon': {
    width: '18px',
    height: '18px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.oauth-provider-icon.google-mark': {
    borderRadius: '50%',
    background: 'conic-gradient(from -45deg, #4285f4 0 25%, #34a853 0 43%, #fbbc05 0 68%, #ea4335 0 84%, #4285f4 0)',
    color: '#fff',
    fontSize: '11px',
    fontWeight: 800,
    lineHeight: 1
  },

  '.oauth-provider-hint': {
    margin: '-2px 0 0',
    color: 'var(--text-faint)',
    fontSize: '10px',
    lineHeight: 1.4,
    textAlign: 'center'
  },

  '.oauth-provider-hint.error': {
    color: 'var(--danger, #e06c75)'
  },

  '.oauth-provider-hint.warning': {
    color: 'var(--warning, #d7a84b)'
  },

  '.signin-modal': {
    maxWidth: '400px',
    padding: '30px'
  },

  '.signin-modal-header': {
    marginBottom: '22px'
  },

  '.signin-modal-header h1': {
    fontSize: '22px',
    fontWeight: 650
  },

  '.signin-provider-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.signin-provider-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },

  '.signin-provider-btn': {
    width: '100%',
    minHeight: '48px',
    fontSize: '13px',
    borderRadius: '8px'
  },

  '.form-actions': {
    marginTop: '0.5rem',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },

  '.form-actions .btn-primary': {
    flex: 1,
    width: 'auto'
  },

  '.btn-primary': {
    width: '100%',
    padding: '0.625rem 1rem',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s'
  },

  '.btn-primary:hover:not(:disabled)': {
    backgroundColor: 'var(--accent-hover)'
  },

  '.btn-primary:disabled': {
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-faint)',
    cursor: 'not-allowed'
  },

  // Header
  '.header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.5rem',
    backgroundColor: 'var(--bg-header)',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.header-left': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flex: 1
  },

  '.header-left h1': {
    fontSize: '1.5rem',
    fontWeight: 600
  },

  '.version-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.25rem 0.5rem',
    backgroundColor: 'var(--bg-badge)',
    borderRadius: '4px',
    fontSize: '0.75rem',
    color: 'var(--success)',
    fontWeight: 600,
    border: '1px solid var(--border-subtle)'
  },

  '.header-center': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },

  '.connection-info': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.35rem 0.75rem',
    backgroundColor: 'var(--bg-badge)',
    borderRadius: '4px',
    fontSize: '0.9rem',
    color: 'var(--text-muted)'
  },

  '.header-right': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '1rem',
    flex: 1
  },

  '.disconnect-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    backgroundColor: 'transparent',
    color: 'var(--danger)',
    border: '1px solid var(--danger)',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 500,
    fontFamily: 'inherit',
    transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease'
  },

  '.disconnect-btn:hover': {
    backgroundColor: 'var(--danger)',
    color: 'var(--text-on-accent)',
    borderColor: 'var(--danger)'
  },

  '.disconnect-btn:active': {
    backgroundColor: 'var(--danger-hover)',
    borderColor: 'var(--danger-hover)'
  },

  '.disconnect-btn-text': {
    lineHeight: 1
  },

  '.header-signin-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '7px 14px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    border: '1px solid var(--accent)',
    borderRadius: '7px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
    fontFamily: 'inherit',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.12)',
    transition: 'filter 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease'
  },

  '.header-signin-btn:hover': {
    filter: 'brightness(1.08)',
    boxShadow: '0 3px 8px rgba(0, 0, 0, 0.16)',
    transform: 'translateY(-1px)'
  },

  '.header-signin-btn:active': {
    transform: 'translateY(0)'
  },

  '.header-signin-btn-text': {
    lineHeight: 1
  },

  '.header-auth-session': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    minWidth: 0,
    margin: 0,
    padding: 0,
    border: 'none',
    borderRadius: 0,
    background: 'transparent',
    boxShadow: 'none',
    color: 'inherit'
  },

  '.header-auth-user': {
    minWidth: 0,
    maxWidth: '220px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '6px 10px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '999px',
    backgroundColor: 'var(--bg-badge)',
    color: 'var(--text-muted)',
    fontSize: '11px',
    fontWeight: 600
  },

  '.header-auth-dot': {
    width: '7px',
    height: '7px',
    flexShrink: 0,
    borderRadius: '50%',
    backgroundColor: 'var(--success)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 14%, transparent)'
  },

  '.header-auth-name': {
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  // Main Content
  '.main-content': {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },

  '.sidebar': {
    width: '250px',
    backgroundColor: 'var(--bg-panel)',
    borderRight: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column'
  },

  '.sidebar-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.sidebar-header h3': {
    fontSize: '1rem',
    fontWeight: 600
  },

  '.sidebar-header button': {
    padding: '0.4rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--success)',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },

  '.sidebar-header button:hover': {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    color: 'var(--success-hover)'
  },

  '.sidebar-search': {
    padding: '0.5rem 1rem'
  },

  '.search-input': {
    width: '100%',
    padding: '0.5rem',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '0.875rem'
  },

  '.search-input:focus': {
    outline: 'none',
    borderColor: 'var(--accent)'
  },

  '.search-input::placeholder': {
    color: 'var(--text-faint)'
  },

  '.database-tree': {
    padding: '0.5rem',
    overflowY: 'auto',
    overflowX: 'hidden'
  },

  '.database-tree::-webkit-scrollbar': {
    width: '8px'
  },

  '.database-tree::-webkit-scrollbar-track': {
    background: 'var(--bg-panel)'
  },

  '.database-tree::-webkit-scrollbar-thumb': {
    background: 'var(--border-strong)',
    borderRadius: '4px'
  },

  '.database-tree::-webkit-scrollbar-thumb:hover': {
    background: 'var(--text-muted)'
  },

  '.server-group-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    userSelect: 'none',
    backgroundColor: 'var(--bg-hover)',
    marginBottom: '0.5rem',
    transition: 'background-color 0.2s'
  },

  '.server-group-header:hover': {
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.server-name': {
    flex: 1,
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--accent)'
  },

  '.db-count': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-panel-inset)',
    padding: '0.125rem 0.5rem',
    borderRadius: '10px'
  },

  '.database-list': {
    listStyle: 'none',
    paddingLeft: '1rem',
    margin: 0
  },

  '.db-tree-item': {
    listStyle: 'none',
    marginBottom: '0.25rem'
  },

  '.db-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },

  '.db-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.db-item.active': {
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.db-expand-icon': {
    width: '12px',
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.db-name': {
    flex: 1,
    fontSize: '0.9rem'
  },

  '.highlight': {
    color: 'var(--accent)',
    fontWeight: 600
  },

  '.db-actions': {
    display: 'flex',
    gap: '0.25rem',
    opacity: 0,
    transition: 'opacity 0.2s'
  },

  '.db-item:hover .db-actions': {
    opacity: 1
  },

  '.db-actions button': {
    padding: '0.25rem',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-muted)',
    borderRadius: '3px',
    transition: 'all 0.2s'
  },

  '.db-actions button:first-child:hover': {
    color: 'var(--success)',
    backgroundColor: 'rgba(76, 175, 80, 0.1)'
  },

  '.db-actions button:last-child:hover': {
    color: 'var(--danger)',
    backgroundColor: 'rgba(244, 67, 54, 0.1)'
  },

  '.db-details': {
    paddingLeft: '2rem',
    paddingTop: '0.25rem',
    paddingBottom: '0.5rem',
    fontSize: '0.8rem',
    color: 'var(--text-muted)'
  },

  '.db-detail-item': {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.25rem 0.5rem',
    borderRadius: '2px'
  },

  '.db-detail-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.db-detail-label': {
    color: 'var(--text-faint)'
  },

  '.db-detail-value': {
    color: 'var(--accent)',
    fontWeight: 500
  },

  // Editor Container
  '.editor-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },

  '.editor-column': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0
  },

  '.editor-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    backgroundColor: 'var(--bg-editor-header)',
    borderBottom: '1px solid var(--border-subtle)',
    height: '37px',
    paddingTop: '4px'
  },

  '.editor-tabs': {
    flex: 1,
    display: 'flex',
    overflowX: 'auto',
    overflowY: 'hidden',
    background: 'transparent',
    alignItems: 'flex-end',
    gap: '2px',
    paddingLeft: '8px'
  },

  '.editor-tabs::-webkit-scrollbar': {
    height: 0
  },

  '.tabs-wrapper': {
    display: 'flex',
    alignItems: 'flex-end',
    minWidth: 'min-content',
    height: '100%',
    gap: '2px'
  },

  '.editor-tab': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 16px',
    background: 'var(--bg-tab)',
    border: 'none',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.08s ease',
    color: 'var(--text-tab)',
    fontSize: '13px',
    position: 'relative',
    height: '32px',
    borderRadius: '8px 8px 0 0',
    marginBottom: '-1px',
    minWidth: '120px',
    maxWidth: '240px'
  },

  '.editor-tab::before': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    left: '-8px',
    width: '8px',
    height: '8px',
    background: 'transparent',
    borderBottomRightRadius: '8px',
    boxShadow: '4px 0 0 0 var(--bg-tab)',
    display: 'none'
  },

  '.editor-tab::after': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    right: '-8px',
    width: '8px',
    height: '8px',
    background: 'transparent',
    borderBottomLeftRadius: '8px',
    boxShadow: '-4px 0 0 0 var(--bg-tab)',
    display: 'none'
  },

  '.editor-tab:hover': {
    background: 'var(--bg-tab-hover)',
    color: 'var(--text-tab-hover)'
  },

  '.editor-tab.active': {
    background: 'var(--bg-tab-active)',
    color: 'var(--text-tab-active)',
    zIndex: 1
  },

  '.editor-tab[draggable="true"]': {
    cursor: 'move'
  },

  '.editor-tab.active::before, .editor-tab.active::after': {
    display: 'block',
    boxShadow: '4px 0 0 0 var(--bg-tab-active)'
  },

  '.editor-tab.active::after': {
    boxShadow: '-4px 0 0 0 var(--bg-tab-active)'
  },

  '.tab-label': {
    userSelect: 'none',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
    minWidth: 0
  },

  '.tab-execute-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    padding: 0,
    background: 'var(--accent)',
    border: 'none',
    borderRadius: '2px',
    cursor: 'pointer',
    transition: 'all 0.08s ease',
    color: 'var(--text-on-accent)',
    flexShrink: 0
  },

  '.tab-execute-btn:hover:not(:disabled)': {
    background: 'var(--accent-hover)'
  },

  '.tab-execute-btn:disabled': {
    opacity: 0.3,
    cursor: 'not-allowed',
    background: 'var(--border-strong)'
  },

  '.tab-close': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    padding: 0,
    background: 'none',
    border: 'none',
    borderRadius: '3px',
    cursor: 'pointer',
    opacity: 0,
    transition: 'all 0.05s ease',
    color: 'inherit',
    flexShrink: 0
  },

  '.editor-tab:hover .tab-close, .editor-tab.active .tab-close': {
    opacity: 1
  },

  '.tab-close:hover': {
    background: 'var(--bg-hover)'
  },

  '.new-tab-btn': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    padding: 0,
    background: 'none',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    color: 'var(--text-muted)',
    transition: 'all 0.08s ease',
    flexShrink: 0,
    marginLeft: '4px',
    marginBottom: '1px'
  },

  '.new-tab-btn:hover': {
    background: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.editor': {
    flex: 1,
    minHeight: '300px',
    overflow: 'hidden'
  },

  // Editor Groups (Split View)
  '.editor-groups': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },

  '.editor-groups.layout-horizontal': {
    flexDirection: 'row',
    gap: '1px'
  },

  '.editor-groups.layout-vertical': {
    flexDirection: 'column',
    gap: '1px'
  },

  '.editor-group': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-editor)',
    position: 'relative'
  },

  '.editor-group-wrapper': {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    position: 'relative'
  },

  '.split-overlay': {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
    zIndex: 1000
  },

  '.split-zone': {
    position: 'absolute',
    backgroundColor: 'rgba(0, 120, 212, 0.1)',
    border: '2px dashed rgba(0, 120, 212, 0.5)',
    pointerEvents: 'all',
    transition: 'background-color 0.15s ease, border-color 0.15s ease'
  },

  '.split-zone:hover': {
    backgroundColor: 'rgba(0, 120, 212, 0.2)',
    borderColor: 'rgba(0, 120, 212, 0.8)'
  },

  '.split-left': {
    top: 0,
    left: 0,
    bottom: 0,
    width: '20%'
  },

  '.split-right': {
    top: 0,
    right: 0,
    bottom: 0,
    width: '20%'
  },

  '.split-top': {
    top: 0,
    left: 0,
    right: 0,
    height: '20%'
  },

  '.split-bottom': {
    bottom: 0,
    left: 0,
    right: 0,
    height: '20%'
  },

  '.split-center': {
    top: '20%',
    left: '20%',
    right: '20%',
    bottom: '20%',
    border: '2px dashed rgba(0, 120, 212, 0.3)',
    backgroundColor: 'rgba(0, 120, 212, 0.05)'
  },

  // Bottom Bar
  '.bottom-bar': {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.15rem 0.5rem',
    backgroundColor: 'var(--bg-editor-header)',
    borderTop: '1px solid var(--border-subtle)',
    minHeight: '20px',
    gap: '1rem',
    zIndex: 100
  },

  '.bottom-bar-left': {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    overflow: 'hidden'
  },

  '.bottom-bar-right': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },

  '.recently-closed': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    overflow: 'hidden'
  },

  '.recently-closed-label': {
    fontSize: '0.6rem',
    color: 'var(--text-faint)',
    whiteSpace: 'nowrap'
  },

  '.recently-closed-tab': {
    padding: '0.05rem 0.35rem',
    fontSize: '0.6rem',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
    lineHeight: 1.3
  },

  '.recently-closed-tab:hover': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)',
    color: 'var(--text-primary)'
  },

  '.bottom-bar-btn': {
    padding: '0.1rem 0.4rem',
    fontSize: '0.65rem',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-strong)',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
    lineHeight: 1.3
  },

  '.bottom-bar-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--accent)',
    color: 'var(--text-primary)'
  },

  '.bottom-bar-btn.active': {
    backgroundColor: 'var(--accent)',
    borderColor: 'var(--accent)',
    color: 'var(--text-on-accent)'
  },

  '.bottom-bar-btn.icon-only': {
    padding: '0.05rem 0.25rem',
    minWidth: '18px',
    fontSize: '0.6rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1.2
  },

  // Output Panel
  '.output-panel': {
    flexShrink: 0,
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },

  '.resize-bar': {
    position: 'relative',
    top: '0',
    left: 0,
    right: 0,
    height: '6px',
    backgroundColor: 'transparent',
    cursor: 'ns-resize',
    zIndex: 1000,
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },

  '.resize-bar:hover': {
    backgroundColor: 'var(--accent)',
    opacity: 0.5,
    height: '6px',
    top: '-3px'
  },

  '.resize-bar:active': {
    backgroundColor: 'var(--accent)',
    opacity: 0.9
  },

  '.output-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.25rem 0.75rem',
    backgroundColor: 'var(--bg-editor-header)',
    borderBottom: '1px solid var(--border-subtle)',
    minHeight: '28px'
  },

  '.output-tabs': {
    display: 'flex',
    gap: '0.25rem'
  },

  '.output-header-actions': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem'
  },

  '.output-tab': {
    padding: '0.2rem 0.6rem',
    backgroundColor: 'transparent',
    border: '1px solid transparent',
    borderRadius: '3px 3px 0 0',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    fontSize: '0.7rem',
    transition: 'all 0.15s',
    lineHeight: 1.3
  },

  '.output-tab:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.output-tab.active': {
    color: 'var(--text-tab-active)',
    backgroundColor: 'var(--bg-tab-active)',
    borderColor: 'var(--border-strong)'
  },

  '.clear-shell-btn': {
    padding: '0.15rem 0.5rem',
    backgroundColor: 'var(--bg-badge)',
    border: '1px solid var(--border-strong)',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    fontSize: '0.65rem',
    transition: 'all 0.15s',
    lineHeight: 1.3
  },

  '.clear-shell-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.toggle-output-btn': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '20px',
    height: '20px',
    padding: 0,
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '2px',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    fontSize: '1rem',
    lineHeight: 1,
    transition: 'all 0.2s'
  },

  '.toggle-output-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.output': {
    flex: 1,
    padding: '1rem',
    overflow: 'auto',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem',
    backgroundColor: 'var(--bg-editor)',
    color: 'var(--syntax-prompt)',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    margin: 0
  },

  // Shell Container
  '.shell-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-editor)',
    overflow: 'hidden'
  },

  '.shell-history': {
    flex: 1,
    padding: '1rem',
    overflowY: 'auto',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem'
  },

  '.shell-entry': {
    marginBottom: '1rem'
  },

  '.shell-command': {
    color: 'var(--syntax-prompt)',
    marginBottom: '0.25rem',
    fontWeight: 600
  },

  '.shell-output': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-panel-inset)',
    padding: '0.5rem',
    borderRadius: '4px',
    marginLeft: '1rem',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    margin: 0
  },

  // Console Container
  '.console-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-editor)',
    overflow: 'hidden'
  },

  // Output Container
  '.output-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-editor)',
    overflow: 'auto',
    maxHeight: '100%'
  },

  '.console-selector': {
    marginRight: '0.5rem'
  },

  '.select-wrapper': {
    position: 'relative',
    display: 'inline-block'
  },

  '.console-select': {
    padding: '0.15rem 0.5rem',
    fontSize: '0.65rem',
    backgroundColor: 'var(--bg-hover)',
    border: '1px solid var(--border-strong)',
    borderRadius: '2px',
    color: 'var(--text-primary)',
    minWidth: '80px',
    lineHeight: 1.3
  },

  '.console-logs': {
    flex: 1,
    padding: '0.5rem',
    overflowY: 'auto',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.75rem'
  },

  '.console-log': {
    marginBottom: '0.75rem',
    borderLeft: '3px solid #666',
    paddingLeft: '0.5rem'
  },

  '.console-log.console-log': {
    borderLeftColor: '#3b9eff'
  },

  '.console-log.console-warn': {
    borderLeftColor: '#ffab00'
  },

  '.console-log.console-error': {
    borderLeftColor: '#ff5252'
  },

  '.console-log.console-info': {
    borderLeftColor: '#00bfa5'
  },

  '.console-log-header': {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '0.25rem',
    fontSize: '0.7rem',
    cursor: 'pointer',
    userSelect: 'none'
  },

  '.console-log-header:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.console-expand-icon': {
    color: 'var(--text-muted)',
    fontSize: '0.6rem',
    display: 'inline-flex',
    alignItems: 'center',
    minWidth: '12px'
  },

  '.console-log-type': {
    fontWeight: 600,
    color: 'var(--text-muted)'
  },

  '.console-log-time': {
    color: 'var(--text-faint)',
    fontSize: '0.65rem'
  },

  '.console-log-content': {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem'
  },

  '.console-log-item': {
    margin: 0,
    padding: '0.25rem 0.5rem',
    backgroundColor: 'var(--bg-panel-inset)',
    borderRadius: '2px',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    color: 'var(--text-primary)',
    fontSize: '0.75rem',
    lineHeight: 1.4
  },

  '.console-object-wrapper': {
    display: 'flex',
    flexDirection: 'column'
  },

  '.console-object-header': {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
    padding: '0.25rem 0.5rem',
    cursor: 'pointer',
    userSelect: 'none',
    borderRadius: '2px'
  },

  '.console-object-header:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.console-object-preview': {
    color: 'var(--accent)',
    fontSize: '0.75rem',
    fontStyle: 'italic'
  },

  // Tree view styles (VSCode-like)
  '.tree-view': {
    fontFamily: "'Consolas', 'Courier New', monospace",
    fontSize: '0.8rem',
    lineHeight: '1.5',
    padding: '0.5rem',
    color: 'var(--syntax-text)',
    userSelect: 'text',
    overflowY: 'auto',
    overflowX: 'auto',
    maxHeight: '100%'
  },

  '.tree-node': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    cursor: 'pointer',
    padding: '0.125rem 0',
    userSelect: 'none'
  },

  '.tree-node:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.tree-expand-icon': {
    width: '12px',
    color: 'var(--text-muted)',
    fontSize: '0.7rem',
    display: 'inline-block',
    textAlign: 'center'
  },

  '.tree-bracket': {
    color: 'var(--syntax-bracket)',
    fontWeight: 'bold'
  },

  '.tree-preview': {
    color: 'var(--syntax-preview)',
    fontStyle: 'italic',
    fontSize: '0.75rem',
    marginLeft: '0.25rem'
  },

  '.tree-line': {
    display: 'flex',
    alignItems: 'center',
    padding: '0.125rem 0',
    gap: '0.25rem',
    lineHeight: '1.4'
  },

  '.tree-key': {
    color: 'var(--syntax-key)',
    fontWeight: '500'
  },

  '.tree-string': {
    color: 'var(--syntax-string)'
  },

  '.tree-number': {
    color: 'var(--syntax-number)'
  },

  '.tree-boolean': {
    color: 'var(--syntax-boolean)'
  },

  '.tree-null': {
    color: 'var(--syntax-null)',
    fontStyle: 'italic'
  },

  '.tree-undefined': {
    color: 'var(--syntax-null)',
    fontStyle: 'italic'
  },

  '.shell-input-container': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1rem',
    backgroundColor: 'var(--bg-panel)',
    borderTop: '1px solid var(--border-subtle)'
  },

  '.shell-prompt': {
    color: 'var(--syntax-prompt)',
    fontFamily: "'Courier New', monospace",
    fontSize: '1rem',
    fontWeight: 600
  },

  '.shell-input': {
    flex: 1,
    padding: '0.5rem',
    backgroundColor: 'var(--bg-editor)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontFamily: "'Courier New', monospace",
    fontSize: '0.9rem',
    outline: 'none'
  },

  '.shell-input:focus': {
    borderColor: 'var(--success)'
  },

  // Empty state
  '.main-content.empty': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--bg-panel)'
  },

  '.empty-state': {
    color: 'var(--text-faint)',
    fontSize: '1.2rem'
  },

  // Context Menu
  '.context-menu': {
    position: 'fixed',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-strong)',
    borderRadius: '4px',
    boxShadow: 'var(--shadow-modal)',
    padding: '4px',
    zIndex: 10000,
    minWidth: '150px'
  },

  '.context-menu-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    padding: '6px 12px',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '2px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    cursor: 'pointer',
    transition: 'background-color 0.1s',
    textAlign: 'left'
  },

  '.context-menu-item:hover:not(:disabled)': {
    backgroundColor: 'var(--accent)'
  },

  '.context-menu-item:disabled': {
    color: 'var(--text-faint)',
    cursor: 'not-allowed'
  },

  '.context-menu-item svg': {
    flexShrink: 0
  },

  '.context-menu-separator': {
    height: '1px',
    backgroundColor: 'var(--border-strong)',
    margin: '4px 0'
  },

  // Activity Bar (right icon sidebar)
  '.activity-bar': {
    width: '48px',
    flexShrink: 0,
    backgroundColor: 'var(--bg-panel)',
    borderLeft: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0'
  },

  '.activity-bar-top, .activity-bar-bottom': {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px'
  },

  '.activity-item': {
    width: '40px',
    height: '40px',
    padding: '0',
    border: 'none',
    borderRadius: '6px',
    background: 'transparent',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'background-color 0.15s, color 0.15s'
  },

  '.activity-item:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)',
    borderColor: 'transparent'
  },

  '.activity-item:focus, .activity-item:focus-visible': {
    outline: 'none',
    backgroundColor: 'var(--bg-hover)'
  },

  '.activity-item.active': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)',
    boxShadow: 'inset 2px 0 0 0 var(--accent)'
  },

  '.activity-signout': {
    color: 'var(--text-faint)'
  },

  '.activity-signout:hover': {
    color: 'var(--danger)',
    backgroundColor: 'color-mix(in srgb, var(--danger) 8%, var(--bg-hover))'
  },

  // Database workspace — sidebar + editor-column row (only in database view)
  '.database-workspace': {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minWidth: 0
  },

  // Service workspace — sidebar + content row (mirrors database-workspace)
  '.service-workspace': {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    minWidth: 0
  },

  '.service-sidebar': {
    flexShrink: 0
  },

  '.api-tree': {
    flex: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
    padding: '0.5rem'
  },

  '.api-tree-empty': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 16px',
    color: 'var(--text-muted)',
    fontSize: '0.9rem',
    textAlign: 'center'
  },

  '.api-tree-empty-text': {
    color: 'var(--text-muted)'
  },

  '.api-list': {
    listStyle: 'none',
    margin: 0,
    padding: 0
  },

  '.api-item-wrapper': {
    marginBottom: '0.125rem'
  },

  '.api-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem',
    borderRadius: '4px',
    cursor: 'pointer',
    color: 'var(--text-primary)',
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },

  '.api-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.api-item.active': {
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.api-method-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '52px',
    padding: '2px 6px',
    borderRadius: '3px',
    fontSize: '0.7rem',
    fontWeight: 600,
    letterSpacing: '0.5px',
    color: '#fff',
    flexShrink: 0
  },

  '.method-get': { backgroundColor: '#2563eb' },
  '.method-post': { backgroundColor: '#16a34a' },
  '.method-put': { backgroundColor: '#ea580c' },
  '.method-patch': { backgroundColor: '#9333ea' },
  '.method-delete': { backgroundColor: '#dc2626' },

  '.api-info': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0
  },

  '.api-path': {
    fontSize: '0.85rem',
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.api-desc': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.api-name-muted': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontStyle: 'italic'
  },

  '.api-actions': {
    display: 'flex',
    gap: '0.25rem',
    opacity: 0,
    transition: 'opacity 0.15s'
  },

  '.api-item:hover .api-actions, .api-item.active .api-actions': {
    opacity: 1
  },

  '.api-actions button': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '3px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.api-actions button:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  // ===== API EDITOR =====
  '.api-editor': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    minWidth: 0,
    minHeight: 0,
    padding: '16px 20px',
    gap: '12px'
  },

  '.api-editor-empty': {
    padding: '0',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.api-empty-state': {
    margin: 'auto',
    textAlign: 'center',
    color: 'var(--text-muted)',
    padding: '64px 32px'
  },

  '.api-editor-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    flexShrink: 0
  },

  '.api-editor-title-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flex: 1,
    minWidth: 0,
    flexWrap: 'wrap'
  },

  '.api-editor-title': {
    fontSize: '20px',
    margin: '0',
    fontWeight: 600
  },

  '.api-editor-path': {
    fontFamily: 'monospace',
    fontSize: '0.9rem',
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-panel-inset)',
    padding: '3px 8px',
    borderRadius: '3px',
    whiteSpace: 'nowrap'
  },

  '.api-editor-desc': {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    fontStyle: 'italic',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: 0,
    flex: '0 1 auto',
    maxWidth: '300px'
  },

  '.api-editor-actions': {
    display: 'flex',
    gap: '8px',
    flexShrink: 0
  },

  '.api-editor-tab-container': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    gap: '0'
  },

  '.api-editor-tabs': {
    display: 'flex',
    borderBottom: '1px solid var(--border-subtle)',
    gap: '0',
    flexShrink: 0
  },

  '.api-editor-tab': {
    padding: '8px 16px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.9rem',
    color: 'var(--text-muted)',
    borderBottom: '2px solid transparent',
    marginBottom: '-1px',
    fontFamily: 'inherit'
  },

  '.api-editor-tab:hover': {
    color: 'var(--text-primary)'
  },

  '.api-editor-tab.active': {
    color: 'var(--text-primary)',
    borderBottom: '2px solid var(--accent)',
    fontWeight: 500
  },

  '.api-tab-pane': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    paddingTop: '16px',
    gap: '12px'
  },

  '.api-tab-route': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.api-tab-handler': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    minHeight: 0
  },

  '.api-handler-inline-field': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0
  },

  '.api-handler-inline-field .api-form-textarea': {
    flex: 1,
    minHeight: 0,
    resize: 'none'
  },

  '.api-inline-editor-host': {
    flex: 1,
    minHeight: 0,
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-run-pane': {
    gap: '12px'
  },

  '.api-run-toolbar': {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    flexShrink: 0
  },

  '.api-run-toolbar-label': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    marginRight: 'auto'
  },

  '.api-run-split': {
    flex: 1,
    display: 'flex',
    gap: '16px',
    minHeight: 0
  },

  '.api-run-col': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: 0,
    minHeight: 0
  },

  '.api-run-col .api-form-textarea': {
    flex: 1,
    minHeight: 0,
    resize: 'none'
  },

  '.api-run-output-body': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    minHeight: 0,
    overflow: 'auto',
    padding: '12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-run-output-field': {
    flex: '0 0 auto',
    maxHeight: '50%'
  },

  '.api-run-output-field .api-form-textarea': {
    flex: '0 0 auto',
    maxHeight: '100%',
    minHeight: '80px',
    resize: 'none'
  },

  '.api-run-placeholder': {
    margin: 'auto',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    fontStyle: 'italic',
    padding: '24px'
  },

  '.api-run-actions': {
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  },

  '.api-run-result': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-run-result.error': {
    borderColor: 'rgba(220, 38, 38, 0.5)',
    backgroundColor: 'rgba(220, 38, 38, 0.05)'
  },

  '.api-run-meta': {
    display: 'flex',
    gap: '12px',
    alignItems: 'center'
  },

  '.api-run-status': {
    fontSize: '0.85rem',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '3px'
  },

  '.api-run-status.ok': {
    backgroundColor: 'rgba(22, 163, 74, 0.15)',
    color: '#16a34a'
  },

  '.api-run-status.fail': {
    backgroundColor: 'rgba(220, 38, 38, 0.15)',
    color: '#dc2626'
  },

  '.api-run-logs': {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '8px',
    backgroundColor: 'var(--bg-panel-inset)',
    borderRadius: '4px',
    maxHeight: '200px',
    overflow: 'auto'
  },

  '.api-run-log-entry': {
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-start',
    fontSize: '0.8rem',
    fontFamily: 'monospace'
  },

  '.api-run-log-text': {
    margin: '0',
    flex: '1',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    color: 'var(--text-primary)'
  },

  '.api-run-log-level-log': {
    color: 'var(--text-muted)',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-info': {
    color: '#2563eb',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-warn': {
    color: '#ea580c',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-error': {
    color: '#dc2626',
    fontWeight: 600,
    minWidth: '48px'
  },

  '.api-run-log-level-debug': {
    color: 'var(--text-muted)',
    fontWeight: 600,
    minWidth: '48px'
  },

  // ===== Postman-like Run UI =====
  '.pm-url-bar': {
    display: 'flex',
    gap: '8px',
    alignItems: 'stretch',
    padding: '8px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px'
  },

  '.pm-method-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0 12px',
    borderRadius: '4px',
    fontWeight: 700,
    fontSize: '0.78rem',
    letterSpacing: '0.04em',
    minWidth: '64px',
    color: '#fff',
    backgroundColor: 'var(--accent)',
    flexShrink: 0
  },

  '.pm-method-badge.method-get': { backgroundColor: '#2563eb' },
  '.pm-method-badge.method-post': { backgroundColor: '#16a34a' },
  '.pm-method-badge.method-put': { backgroundColor: '#d97706' },
  '.pm-method-badge.method-patch': { backgroundColor: '#7c3aed' },
  '.pm-method-badge.method-delete': { backgroundColor: '#dc2626' },

  '.pm-url-input-wrap': {
    flex: 1,
    display: 'flex',
    alignItems: 'stretch'
  },

  '.pm-url-input': {
    flex: 1,
    width: '100%',
    padding: '0 12px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    font: 'inherit',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.85rem',
    outline: 'none'
  },

  '.pm-url-input:focus': {
    borderColor: 'var(--accent)'
  },

  '.pm-send-btn': {
    padding: '0 20px',
    borderRadius: '4px',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
    border: 'none',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    flexShrink: 0
  },

  '.pm-send-btn:hover': {
    backgroundColor: 'var(--accent-hover, var(--accent))'
  },

  '.pm-send-btn:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  },

  '.pm-request': {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0
  },

  '.pm-request-tabs': {
    borderBottom: '1px solid var(--border-subtle)',
    flexShrink: 0
  },

  '.pm-tab-count': {
    marginLeft: '6px',
    color: 'var(--text-muted)',
    fontSize: '0.75rem'
  },

  '.pm-section': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '12px 4px'
  },

  '.pm-section-group': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },

  '.pm-section-title': {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em'
  },

  '.pm-kv-row': {
    display: 'grid',
    gridTemplateColumns: '180px 1fr',
    gap: '8px',
    alignItems: 'center'
  },

  '.pm-kv-key': {
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.83rem',
    color: 'var(--text-primary)',
    padding: '4px 8px',
    backgroundColor: 'var(--bg-hover)',
    borderRadius: '3px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.pm-kv-value': {
    width: '100%',
    padding: '4px 8px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '3px',
    font: 'inherit',
    fontSize: '0.85rem',
    outline: 'none'
  },

  '.pm-kv-value:focus': {
    borderColor: 'var(--accent)'
  },

  '.pm-hint': {
    fontSize: '0.78rem',
    color: 'var(--text-muted)',
    padding: '8px 10px',
    backgroundColor: 'var(--bg-hover)',
    borderRadius: '4px',
    lineHeight: 1.5
  },

  '.pm-empty': {
    padding: '24px 12px',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    textAlign: 'center',
    backgroundColor: 'var(--bg-hover)',
    borderRadius: '4px'
  },

  '.pm-body-pane': {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    paddingTop: '8px'
  },

  '.pm-body-toolbar': {
    display: 'flex',
    gap: '6px',
    marginBottom: '6px'
  },

  '.pm-body-tag': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '2px 8px',
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-muted)',
    fontSize: '0.72rem',
    fontWeight: 600,
    borderRadius: '3px'
  },

  '.pm-body-tag-lang': {
    color: 'var(--accent)',
    backgroundColor: 'rgba(99, 102, 241, 0.1)'
  },

  '.pm-body-editor': {
    flex: 1,
    minHeight: '160px',
    resize: 'vertical',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.85rem',
    lineHeight: 1.6
  },

  '.pm-headers-pane': {
    paddingTop: '8px'
  },

  '.pm-headers-schema': {
    padding: '10px 12px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.83rem',
    color: 'var(--text-primary)',
    whiteSpace: 'pre-wrap',
    margin: 0
  },

  '.pm-response': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    padding: '12px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    marginTop: '8px',
    minHeight: '200px'
  },

  '.pm-response-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexShrink: 0
  },

  '.pm-response-title': {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },

  '.pm-response-meta': {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    fontSize: '0.78rem',
    color: 'var(--text-muted)'
  },

  '.pm-status-badge': {
    display: 'inline-flex',
    padding: '2px 8px',
    borderRadius: '3px',
    fontSize: '0.72rem',
    fontWeight: 700,
    color: '#fff'
  },

  '.pm-status-ok': { backgroundColor: '#16a34a' },
  '.pm-status-fail': { backgroundColor: '#dc2626' },

  '.pm-response-empty': {
    padding: '32px 16px',
    color: 'var(--text-muted)',
    fontSize: '0.85rem',
    textAlign: 'center'
  },

  '.pm-response-error': {
    margin: 0
  },

  '.pm-response-body': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
    minHeight: 0
  },

  '.pm-response-tabs': {
    borderBottom: '1px solid var(--border-subtle)',
    flexShrink: 0
  },

  '.pm-response-output': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
    minHeight: 0
  },

  '.pm-response-toolbar': {
    display: 'flex',
    gap: '4px',
    flexShrink: 0
  },

  '.pm-format-btn': {
    padding: '3px 10px',
    fontSize: '0.72rem',
    cursor: 'pointer',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    border: '1px solid transparent',
    borderRadius: '3px'
  },

  '.pm-format-btn:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.pm-format-btn.active': {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    color: 'var(--accent)',
    borderColor: 'rgba(99, 102, 241, 0.3)'
  },

  '.pm-response-output-body': {
    flex: 1,
    minHeight: '120px',
    padding: '10px 12px',
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontFamily: 'var(--font-mono, ui-monospace, monospace)',
    fontSize: '0.83rem',
    color: 'var(--text-primary)',
    whiteSpace: 'pre-wrap',
    overflow: 'auto',
    margin: 0
  },

  '.api-btn': {
    padding: '6px 14px',
    borderRadius: '4px',
    fontSize: '0.85rem',
    fontWeight: 500,
    cursor: 'pointer',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)'
  },

  '.api-btn:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.api-btn-primary': {
    backgroundColor: 'var(--accent)',
    color: '#fff',
    borderColor: 'var(--accent)'
  },

  '.api-btn-primary:hover': {
    backgroundColor: 'var(--accent-hover, var(--accent))'
  },

  '.api-btn-danger': {
    backgroundColor: 'transparent',
    color: '#dc2626',
    borderColor: 'rgba(220, 38, 38, 0.5)'
  },

  '.api-btn-danger:hover': {
    backgroundColor: 'rgba(220, 38, 38, 0.1)'
  },

  '.api-error': {
    padding: '10px 12px',
    borderRadius: '4px',
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    color: '#dc2626',
    fontSize: '0.85rem',
    border: '1px solid rgba(220, 38, 38, 0.3)',
    flexShrink: 0
  },

  '.api-form-row': {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start'
  },

  '.api-form-field': {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    minWidth: 0
  },

  '.api-form-field-grow': {
    flex: 1,
    minWidth: 0
  },

  '.api-form-label': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px'
  },

  '.api-form-input, .api-form-select': {
    padding: '6px 8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontFamily: 'inherit'
  },

  '.api-form-input:focus, .api-form-select:focus, .api-form-textarea:focus': {
    outline: 'none',
    borderColor: 'var(--accent)'
  },

  '.api-form-textarea': {
    padding: '8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontFamily: 'inherit',
    resize: 'vertical',
    width: '100%',
    boxSizing: 'border-box'
  },

  '.api-form-code': {
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    minHeight: '120px'
  },

  '.api-form-schema': {
    fontFamily: 'monospace',
    fontSize: '0.8rem',
    minHeight: '120px'
  },

  '.api-form-schema.invalid': {
    borderColor: '#dc2626',
    backgroundColor: 'rgba(220, 38, 38, 0.05)'
  },

  '.api-schemas': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minHeight: 0,
    alignItems: 'stretch'
  },

  '.api-schemas .api-form-field': {
    flex: 1,
    minHeight: 0
  },

  '.api-schemas .api-form-schema': {
    flex: 1,
    minHeight: 0,
    resize: 'none'
  },

  '.api-section-title': {
    fontSize: '1rem',
    fontWeight: 600,
    margin: '8px 0 0 0',
    color: 'var(--text-primary)'
  },

  '.api-handler-toggle': {
    display: 'inline-flex',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    overflow: 'hidden',
    alignSelf: 'flex-start',
    flexShrink: 0
  },

  '.api-tab': {
    padding: '6px 14px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.85rem',
    color: 'var(--text-muted)'
  },

  '.api-tab.active': {
    backgroundColor: 'var(--accent)',
    color: '#fff'
  },

  '.api-meta': {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
    flexShrink: 0
  },

  '.api-meta-item': {
    fontSize: '0.75rem',
    color: 'var(--text-muted)'
  },

  '.service-content': {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    minWidth: 0,
    minHeight: 0
  },

  // View wrapper — one per top-level page (Home / Database / Service / Settings).
  // All views live in the DOM at once; inactive ones get `.hidden`.
  '.view': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minWidth: 0,
    minHeight: 0
  },

  '.view.hidden': {
    display: 'none'
  },

  // Generic page (Home / Service / Settings)
  '.page': {
    flex: 1,
    overflow: 'auto',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    minWidth: 0
  },

  '.page-inner': {
    maxWidth: '780px',
    margin: '0 auto',
    padding: '48px 32px'
  },

  '.page-title': {
    fontSize: '28px',
    fontWeight: 600,
    marginBottom: '8px',
    color: 'var(--text-primary)'
  },

  '.page-subtitle': {
    fontSize: '15px',
    color: 'var(--text-muted)',
    marginBottom: '32px',
    lineHeight: 1.6
  },

  '.page-placeholder': {
    marginTop: '24px',
    padding: '32px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '8px',
    textAlign: 'center' as const
  },

  '.page-placeholder-text': {
    fontSize: '16px',
    fontWeight: 500,
    color: 'var(--text-primary)',
    marginBottom: '8px'
  },

  '.page-placeholder-hint': {
    fontSize: '13px',
    color: 'var(--text-muted)',
    lineHeight: 1.5
  },

  // Home page
  '.home-signin-card': {
    display: 'grid',
    gridTemplateColumns: '48px minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: '16px',
    padding: '20px',
    marginBottom: '16px',
    border: '1px solid color-mix(in srgb, var(--accent) 32%, var(--border-subtle))',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent) 8%, var(--bg-panel)), var(--bg-panel) 58%)',
    boxShadow: '0 5px 18px rgba(0, 0, 0, 0.05)'
  },

  '.home-signin-icon': {
    width: '48px',
    height: '48px',
    display: 'grid',
    placeItems: 'center',
    borderRadius: '12px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)'
  },

  '.home-signin-card.authenticated': {
    gridTemplateColumns: '48px minmax(0, 1fr)',
    borderColor: 'color-mix(in srgb, var(--success) 34%, var(--border-subtle))',
    background: 'linear-gradient(135deg, color-mix(in srgb, var(--success) 8%, var(--bg-panel)), var(--bg-panel) 58%)'
  },

  '.home-signin-icon.authenticated': {
    backgroundColor: 'var(--success)'
  },

  '.home-signin-kicker.authenticated': {
    color: 'var(--success)'
  },

  '.home-signin-copy': {
    minWidth: 0
  },

  '.home-signin-kicker': {
    marginBottom: '3px',
    color: 'var(--accent)',
    fontSize: '9px',
    fontWeight: 700,
    letterSpacing: '0.13em'
  },

  '.home-signin-title': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '16px',
    fontWeight: 650
  },

  '.home-signin-description': {
    margin: '5px 0 10px',
    color: 'var(--text-muted)',
    fontSize: '12px',
    lineHeight: 1.45
  },

  '.home-signin-providers': {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '7px'
  },

  '.home-provider-chip': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '999px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 600
  },

  '.home-google-mark': {
    display: 'inline-grid',
    placeItems: 'center',
    width: '14px',
    height: '14px',
    color: '#4285f4',
    fontSize: '11px',
    fontWeight: 800
  },

  '.home-signin-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    minWidth: '104px',
    padding: '9px 16px',
    border: '1px solid var(--accent)',
    borderRadius: '7px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '13px',
    fontWeight: 600,
    transition: 'filter 0.15s ease, transform 0.15s ease'
  },

  '.home-signin-btn:hover': {
    filter: 'brightness(1.08)',
    transform: 'translateY(-1px)'
  },

  '.home-card': {
    padding: '24px',
    marginBottom: '20px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.home-card.success': {
    borderColor: '#4caf50'
  },

  '.home-card-title': {
    fontSize: '16px',
    fontWeight: 600,
    marginBottom: '8px',
    color: 'var(--text-primary)'
  },

  '.home-card-text': {
    fontSize: '14px',
    color: 'var(--text-primary)',
    marginBottom: '8px',
    lineHeight: 1.6
  },

  '.home-card-hint': {
    fontSize: '13px',
    color: 'var(--text-muted)',
    lineHeight: 1.5
  },

  '.home-card code': {
    backgroundColor: 'var(--bg-hover)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '13px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
  },

  '.home-connect-btn': {
    marginTop: '8px',
    padding: '10px 20px',
    border: 'none',
    borderRadius: '6px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer'
  },

  '.home-connect-btn:hover': {
    filter: 'brightness(1.1)'
  },

  '.home-connections-section': {
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },

  '.connections-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px'
  },

  '.connections-title': {
    margin: 0,
    fontSize: '15px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    letterSpacing: '0.01em'
  },

  '.new-connection-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    border: '1px solid var(--accent)',
    borderRadius: '6px',
    backgroundColor: 'transparent',
    color: 'var(--accent)',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s ease, color 0.15s ease'
  },

  '.new-connection-btn:hover': {
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)'
  },

  '.new-connection-btn-text': {
    lineHeight: 1
  },

  '.connection-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.connection-card': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel-inset)',
    cursor: 'pointer',
    transition: 'border-color 0.15s ease, background-color 0.15s ease'
  },

  '.connection-card:hover': {
    borderColor: 'var(--accent)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.connection-card-icon': {
    width: '36px',
    height: '36px',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '6px',
    backgroundColor: 'rgba(0, 122, 204, 0.1)',
    color: 'var(--accent)'
  },

  '.connection-card-body': {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '3px'
  },

  '.connection-card-name': {
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.connection-card-meta': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12px'
  },

  '.connection-card-uri': {
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-muted)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.connection-card-badge': {
    flexShrink: 0,
    padding: '2px 7px',
    borderRadius: '10px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.04em'
  },

  '.connection-card-actions': {
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },

  '.connection-card-action-btn': {
    width: '26px',
    height: '26px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    border: '1px solid transparent',
    borderRadius: '4px',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease'
  },

  '.connection-card-action-btn:hover': {
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)'
  },

  '.connection-card-action-btn.danger:hover': {
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    color: 'var(--warning)',
    borderColor: 'rgba(244, 63, 94, 0.3)'
  },

  '.connections-empty': {
    padding: '32px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    textAlign: 'center',
    border: '1px dashed var(--border-strong)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.connections-empty-icon': {
    width: '56px',
    height: '56px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-muted)'
  },

  '.connections-empty-title': {
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },

  '.connections-empty-hint': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    maxWidth: '280px',
    lineHeight: 1.5
  },

  '.connections-empty-hint code': {
    padding: '1px 5px',
    borderRadius: '3px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--accent)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontSize: '11px'
  },

  '.btn-secondary': {
    padding: '8px 16px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s ease, border-color 0.15s ease'
  },

  '.btn-secondary:hover:not(:disabled)': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)'
  },

  '.btn-secondary:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  },

  '.home-list': {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },

  '.home-list-item': {
    fontSize: '14px',
    color: 'var(--text-primary)',
    lineHeight: 1.6,
    paddingLeft: '16px',
    position: 'relative'
  },

  '.home-list-item::before': {
    content: '"›"',
    position: 'absolute',
    left: 0,
    color: 'var(--accent)'
  },

  '.home-list-item code': {
    backgroundColor: 'var(--bg-hover)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '13px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
  },

  // Settings page
  '.settings-section': {
    padding: '20px 24px',
    marginBottom: '20px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.settings-section-title': {
    fontSize: '15px',
    fontWeight: 600,
    marginBottom: '16px',
    color: 'var(--text-primary)'
  },

  '.settings-row': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px'
  },

  '.settings-row-text': {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },

  '.settings-row-label': {
    fontSize: '14px',
    color: 'var(--text-primary)',
    fontWeight: 500
  },

  '.settings-row-hint': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    lineHeight: 1.5
  },

  '.settings-field': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.settings-field-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px'
  },

  '.settings-field-actions': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },

  '.settings-url-input': {
    width: '100%',
    boxSizing: 'border-box',
    padding: '9px 11px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    outline: 'none',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
  },

  '.settings-url-input:focus': {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 2px color-mix(in srgb, var(--accent) 18%, transparent)'
  },

  '.settings-reset-btn': {
    flex: '0 0 auto',
    padding: '5px 9px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    fontSize: '12px',
    cursor: 'pointer'
  },

  '.settings-reset-btn:hover': {
    borderColor: 'var(--accent)',
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.settings-save-btn': {
    flex: '0 0 auto',
    padding: '6px 13px',
    border: '1px solid var(--accent)',
    borderRadius: '6px',
    backgroundColor: 'var(--accent)',
    color: '#fff',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  },

  '.settings-save-btn:hover:not(:disabled)': {
    filter: 'brightness(1.08)'
  },

  '.settings-save-btn:disabled': {
    opacity: 0.45,
    cursor: 'default'
  },

  '.settings-theme-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    cursor: 'pointer'
  },

  '.settings-theme-btn:hover': {
    borderColor: 'var(--accent)'
  },

  '.settings-about-text': {
    fontSize: '14px',
    color: 'var(--text-primary)',
    lineHeight: 1.6
  },

  '.middleware-workspace': {
    flex: 1,
    display: 'flex',
    minHeight: 0,
    overflow: 'hidden'
  },

  '.middleware-sidebar': {
    flex: '0 0 260px',
    borderRight: '1px solid var(--border-subtle)'
  },

  '.middleware-content': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    overflow: 'hidden'
  },

  '.middleware-tree': {
    flex: 1,
    overflowY: 'auto',
    padding: '8px'
  },

  '.middleware-list': {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },

  '.middleware-item-wrapper': {
    listStyle: 'none'
  },

  '.middleware-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 10px',
    borderRadius: '6px',
    cursor: 'pointer',
    border: '1px solid transparent',
    transition: 'background-color 0.15s, border-color 0.15s'
  },

  '.middleware-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.middleware-item.active': {
    backgroundColor: 'var(--bg-active)',
    borderColor: 'var(--accent)'
  },

  '.middleware-info': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0
  },

  '.middleware-name': {
    fontSize: '13px',
    fontWeight: 500,
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.middleware-desc': {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },

  '.middleware-name-muted': {
    fontSize: '11px',
    color: 'var(--text-tertiary)'
  },

  '.middleware-actions': {
    display: 'flex',
    gap: '4px',
    opacity: 0,
    transition: 'opacity 0.15s'
  },

  '.middleware-item:hover .middleware-actions': {
    opacity: 1
  },

  '.middleware-actions button': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.middleware-actions button:hover': {
    backgroundColor: 'var(--bg-hover)',
    color: 'var(--text-primary)'
  },

  '.middleware-tree-empty': {
    padding: '24px 12px',
    textAlign: 'center'
  },

  '.middleware-tree-empty-text': {
    fontSize: '12px',
    color: 'var(--text-tertiary)',
    display: 'block'
  },

  '.middleware-editor': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '24px',
    gap: '16px',
    overflow: 'hidden',
    minHeight: 0
  },

  '.middleware-editor-empty': {
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.middleware-empty-state': {
    textAlign: 'center',
    color: 'var(--text-secondary)'
  },

  '.middleware-editor-header': {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '16px',
    flexWrap: 'wrap'
  },

  '.middleware-editor-title-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap'
  },

  '.middleware-editor-title': {
    margin: 0
  },

  '.middleware-editor-desc': {
    fontSize: '13px',
    color: 'var(--text-secondary)'
  },

  '.middleware-editor-actions': {
    display: 'flex',
    gap: '8px'
  },

  '.middleware-editor-description-row': {
    flex: '0 0 auto'
  },

  '.middleware-editor-code-field': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0
  },

  '.middleware-inline-editor-host': {
    flex: 1,
    minHeight: '320px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-panel)'
  },

  '.middleware-chain': {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    alignItems: 'center',
    padding: '8px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.chain-item': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 8px',
    backgroundColor: 'var(--bg-active)',
    border: '1px solid var(--accent)',
    borderRadius: '4px',
    fontSize: '12px',
    color: 'var(--text-primary)'
  },

  '.chain-item-missing': {
    backgroundColor: 'var(--bg-danger-soft, rgba(255, 0, 0, 0.08))',
    borderColor: 'var(--danger, #d33)',
    color: 'var(--danger, #d33)'
  },

  '.chain-item-index': {
    fontSize: '10px',
    color: 'var(--text-tertiary)',
    fontWeight: 600
  },

  '.chain-item-name': {
    fontWeight: 500
  },

  '.chain-item-remove': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 0
  },

  '.chain-item-remove:hover': {
    color: 'var(--danger, #d33)'
  },

  '.chain-add': {
    display: 'inline-flex',
    alignItems: 'center'
  },

  '.chain-add-empty': {
    fontSize: '12px',
    color: 'var(--text-tertiary)',
    fontStyle: 'italic'
  },

  '.chain-add-select': {
    padding: '4px 8px',
    backgroundColor: 'var(--bg-input)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontSize: '12px',
    cursor: 'pointer'
  },

  '.api-params': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },

  '.api-params-tabs': {
    alignSelf: 'flex-start'
  },

  '.api-params-empty': {
    padding: '12px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-tertiary)',
    fontSize: '0.85rem',
    fontStyle: 'italic'
  },

  '.api-params-table': {
    display: 'flex',
    flexDirection: 'column',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-panel)'
  },

  '.api-params-row': {
    display: 'grid',
    gridTemplateColumns: 'minmax(120px, 1fr) minmax(110px, 0.8fr) 80px minmax(120px, 1.2fr) 32px',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 8px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.api-params-row:last-child': {
    borderBottom: 'none'
  },

  '.api-params-header': {
    backgroundColor: 'var(--bg-active)',
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    fontWeight: 600
  },

  '.api-params-header .api-params-cell': {
    padding: '2px 4px'
  },

  '.api-params-cell': {
    minWidth: 0
  },

  '.api-params-cell input, .api-params-cell select': {
    width: '100%',
    padding: '4px 6px',
    fontSize: '0.85rem'
  },

  '.api-params-checkbox': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  '.api-params-checkbox input': {
    width: 'auto'
  },

  '.api-params-remove': {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 0
  },

  '.api-params-remove:hover': {
    color: 'var(--danger, #d33)'
  },

  '.api-btn-ghost': {
    alignSelf: 'flex-start',
    backgroundColor: 'transparent',
    borderColor: 'var(--border-subtle)',
    color: 'var(--text-secondary)',
    borderStyle: 'dashed'
  },

  '.api-btn-ghost:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  // ===== Packages view =====
  '.package-item': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 8px',
    borderRadius: '4px',
    cursor: 'pointer',
    userSelect: 'none',
    color: 'var(--text-primary)',
    borderLeft: '2px solid transparent',
    transition: 'background-color 0.15s, border-color 0.15s'
  },

  '.package-item:hover': {
    backgroundColor: 'var(--bg-hover)'
  },

  '.package-item.active': {
    backgroundColor: 'var(--bg-panel-inset)',
    borderLeftColor: 'var(--accent)'
  },

  '.package-item-icon': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    flexShrink: 0
  },

  '.package-item.active .package-item-icon': {
    color: 'var(--accent)'
  },

  '.package-item-name': {
    flex: 1,
    fontSize: '13px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-primary)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0
  },

  '.package-item-version': {
    fontSize: '10px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-badge)',
    padding: '1px 6px',
    borderRadius: '8px',
    border: '1px solid var(--border-subtle)',
    flexShrink: 0
  },

  '.package-item-actions': {
    display: 'flex',
    gap: '2px',
    opacity: 0,
    transition: 'opacity 0.15s',
    flexShrink: 0
  },

  '.package-item:hover .package-item-actions, .package-item.active .package-item-actions': {
    opacity: 1
  },

  '.package-item-actions button': {
    padding: '4px',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-muted)',
    borderRadius: '3px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color 0.15s, background-color 0.15s'
  },

  '.package-item-actions button:hover': {
    color: 'var(--danger)',
    backgroundColor: 'rgba(244, 67, 54, 0.1)'
  },

  '.package-item-actions button:disabled': {
    opacity: 0.4,
    cursor: 'not-allowed'
  },

  '.package-detail': {
    flex: 1,
    overflow: 'auto',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)'
  },

  '.package-detail-empty': {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '64px 32px',
    textAlign: 'center',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)'
  },

  '.package-detail-empty-icon': {
    width: '64px',
    height: '64px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-faint)',
    backgroundColor: 'var(--bg-panel)',
    border: '1px dashed var(--border-strong)',
    borderRadius: '12px',
    marginBottom: '20px'
  },

  '.package-detail-empty-title': {
    fontSize: '16px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    marginBottom: '6px'
  },

  '.package-detail-empty-hint': {
    fontSize: '13px',
    color: 'var(--text-muted)',
    maxWidth: '320px',
    lineHeight: 1.6
  },

  '.package-detail-card': {
    padding: '32px',
    maxWidth: '880px',
    margin: '0 auto'
  },

  '.package-detail-header': {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '16px',
    paddingBottom: '20px',
    marginBottom: '20px',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.package-detail-icon': {
    width: '56px',
    height: '56px',
    flexShrink: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--accent)',
    backgroundColor: 'rgba(0, 122, 204, 0.1)',
    border: '1px solid rgba(0, 122, 204, 0.25)',
    borderRadius: '12px'
  },

  '.package-detail-title-block': {
    flex: 1,
    minWidth: 0
  },

  '.package-detail-name-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '8px',
    flexWrap: 'wrap'
  },

  '.package-detail-name': {
    fontSize: '22px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    lineHeight: 1.2,
    wordBreak: 'break-all'
  },

  '.package-version-chip': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 10px',
    backgroundColor: 'var(--bg-badge)',
    color: 'var(--success)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    fontSize: '12px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontWeight: 500
  },

  '.package-scope-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 10px',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    color: '#818cf8',
    border: '1px solid rgba(99, 102, 241, 0.25)',
    borderRadius: '12px',
    fontSize: '11px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontWeight: 600,
    letterSpacing: '0.02em'
  },

  '.package-detail-meta': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '12px',
    color: 'var(--text-muted)'
  },

  '.package-detail-meta-item': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px'
  },

  '.package-detail-meta-icon': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-faint)'
  },

  '.package-detail-meta-icon.ok': {
    color: 'var(--success)'
  },

  '.package-detail-meta-icon.muted': {
    color: 'var(--text-faint)'
  },

  '.package-detail-actions': {
    display: 'flex',
    gap: '8px',
    flexShrink: 0
  },

  '.package-detail-action-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-primary)',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'background-color 0.15s, border-color 0.15s, color 0.15s'
  },

  '.package-detail-action-btn:hover:not(:disabled)': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)'
  },

  '.package-detail-action-btn.danger': {
    color: 'var(--danger)',
    borderColor: 'rgba(244, 67, 54, 0.4)'
  },

  '.package-detail-action-btn.danger:hover:not(:disabled)': {
    backgroundColor: 'rgba(244, 67, 54, 0.08)',
    borderColor: 'var(--danger)'
  },

  '.package-detail-action-btn:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  },

  '.package-detail-section': {
    marginBottom: '24px'
  },

  '.package-detail-section:last-child': {
    marginBottom: 0
  },

  '.package-detail-section-title': {
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    marginBottom: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },

  '.package-detail-section-count': {
    color: 'var(--text-faint)',
    fontWeight: 500
  },

  '.package-detail-default-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 14px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    fontSize: '13px'
  },

  '.package-detail-default-icon': {
    width: '20px',
    height: '20px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    flexShrink: 0
  },

  '.package-detail-default-icon.yes': {
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    color: 'var(--success)'
  },

  '.package-detail-default-icon.no': {
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    color: 'var(--warning)'
  },

  '.package-detail-default-text': {
    color: 'var(--text-primary)'
  },

  '.package-detail-default-hint': {
    marginLeft: 'auto',
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
  },

  '.package-export-grid': {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '6px'
  },

  '.package-export-chip': {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 10px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    fontSize: '12px',
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    color: 'var(--text-primary)',
    transition: 'background-color 0.15s, border-color 0.15s'
  },

  '.package-export-chip:hover': {
    backgroundColor: 'var(--bg-hover)',
    borderColor: 'var(--border-strong)'
  },

  '.package-export-chip-icon': {
    color: 'var(--accent)',
    flexShrink: 0
  },

  '.package-export-chip-name': {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0
  },

  '.package-export-empty': {
    padding: '16px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '6px',
    color: 'var(--text-muted)',
    fontSize: '13px',
    textAlign: 'center',
    fontStyle: 'italic'
  },

  '.package-detail-working': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '3px 10px',
    backgroundColor: 'rgba(0, 122, 204, 0.1)',
    color: 'var(--accent)',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: 500
  },

  '.package-detail-working-dot': {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent)',
    animation: 'package-pulse 1.2s ease-in-out infinite'
  },

  '.package-tree-empty': {
    padding: '24px 12px',
    textAlign: 'center'
  },

  '.package-tree-empty-text': {
    fontSize: '12px',
    color: 'var(--text-faint)',
    fontStyle: 'italic'
  },

  // ===== Docker Page =====
  '.page-docker': {
    padding: '0'
  },

  '.docker-section': {
    marginBottom: '28px'
  },

  '.docker-section-title': {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-primary)',
    margin: '0 0 12px 0'
  },

  '.docker-flavor-grid': {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },

  '.docker-flavor-card': {
    padding: '16px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel-inset)',
    cursor: 'pointer',
    transition: 'border-color 0.15s ease, background-color 0.15s ease'
  },

  '.docker-flavor-card:hover': {
    borderColor: 'var(--border-strong)'
  },

  '.docker-flavor-card.active': {
    borderColor: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 10%, var(--bg-panel-inset))'
  },

  '.docker-flavor-card-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '6px',
    color: 'var(--text-primary)'
  },

  '.docker-flavor-card-title': {
    fontSize: '14px',
    fontWeight: '600',
    flex: '1'
  },

  '.docker-flavor-card-check': {
    fontSize: '14px',
    color: 'var(--accent)',
    fontWeight: '700'
  },

  '.docker-flavor-card-desc': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    margin: '0',
    lineHeight: '1.5'
  },

  '.docker-form': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },

  '.docker-form-row': {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start'
  },

  '.docker-form-field': {
    flex: '1',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '12px',
    color: 'var(--text-muted)'
  },

  '.docker-form-field-small': {
    flex: '0 0 160px'
  },

  '.docker-input': {
    padding: '6px 10px',
    backgroundColor: 'var(--bg-editor)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    fontSize: '13px',
    fontFamily: 'inherit',
    outline: 'none'
  },

  '.docker-input:focus': {
    borderColor: 'var(--accent)'
  },

  '.docker-build-row': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px'
  },

  '.docker-build-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 18px',
    backgroundColor: 'var(--accent)',
    color: 'var(--text-on-accent)',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease'
  },

  '.docker-build-btn:hover:not(:disabled)': {
    backgroundColor: 'var(--accent-hover)'
  },

  '.docker-build-btn:disabled': {
    opacity: '0.5',
    cursor: 'not-allowed'
  },

  '.docker-log-section': {
    marginBottom: '0'
  },

  '.docker-log-header': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '12px'
  },

  '.docker-log-panel': {
    backgroundColor: '#0c0c0c',
    color: '#d4d4d4',
    padding: '12px 14px',
    borderRadius: '8px',
    border: '1px solid var(--border-subtle)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    fontSize: '12px',
    lineHeight: '1.55',
    margin: '0',
    maxHeight: '420px',
    overflowY: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word'
  },

  '.docker-log-empty': {
    color: 'var(--text-faint)',
    fontStyle: 'italic'
  },

  // ===== Docker Images List =====
  '.docker-images-section': {
    marginTop: '32px'
  },
  '.docker-images-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '6px'
  },
  '.docker-images-header .docker-section-title': {
    margin: '0',
    fontSize: '15px',
    fontWeight: '600',
    letterSpacing: '-0.01em'
  },
  '.docker-section-count': {
    fontSize: '11px',
    fontWeight: '600',
    color: 'var(--text-muted)',
    padding: '2px 8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '999px',
    backgroundColor: 'var(--bg-badge)',
    fontVariantNumeric: 'tabular-nums',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },
  '.docker-section-hint': {
    color: 'var(--text-faint)',
    fontSize: '12px',
    lineHeight: '1.5',
    margin: '0 0 18px 0'
  },
  '.docker-image-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  '.docker-image-card': {
    border: '1px solid var(--border-subtle)',
    borderRadius: '10px',
    backgroundColor: 'var(--bg-panel)',
    overflow: 'hidden',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)'
  },
  '.docker-image-card:hover': {
    borderColor: 'var(--border-strong)',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
  },
  '.docker-image-card.expanded': {
    borderColor: 'var(--accent)',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.12), 0 0 0 1px var(--accent)'
  },
  '.docker-image-card-header': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 18px',
    cursor: 'pointer',
    userSelect: 'none',
    transition: 'background-color 0.12s ease'
  },
  '.docker-image-card-header:hover': {
    backgroundColor: 'var(--bg-hover)'
  },
  '.docker-image-card.expanded .docker-image-card-header': {
    backgroundColor: 'var(--bg-hover)'
  },
  '.docker-image-name': {
    fontWeight: '600',
    fontSize: '14px',
    flex: '1',
    color: 'var(--text-primary)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    letterSpacing: '-0.01em'
  },
  '.docker-image-size': {
    fontSize: '11px',
    fontWeight: '500',
    padding: '3px 9px',
    backgroundColor: 'var(--bg-badge)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '999px',
    color: 'var(--text-muted)',
    fontVariantNumeric: 'tabular-nums'
  },
  '.docker-image-created': {
    fontSize: '11px',
    color: 'var(--text-faint)',
    fontVariantNumeric: 'tabular-nums'
  },
  '.docker-image-id': {
    fontSize: '11px',
    color: 'var(--text-faint)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    opacity: '0.7'
  },
  '.docker-image-chevron': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    transition: 'transform 0.15s ease, color 0.15s ease',
    marginLeft: '4px'
  },
  '.docker-image-card.expanded .docker-image-chevron': {
    color: 'var(--accent)'
  },
  '.docker-image-expanded': {
    padding: '20px 22px 22px',
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel-inset)',
    backgroundImage: 'linear-gradient(to right, var(--accent) 0, var(--accent) 3px, transparent 3px)',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  '.docker-subsection-title': {
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--text-muted)',
    margin: '0 0 10px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  '.docker-subsection-title::before': {
    content: '""',
    width: '3px',
    height: '12px',
    backgroundColor: 'var(--accent)',
    borderRadius: '2px'
  },
  '.docker-empty-hint': {
    color: 'var(--text-faint)',
    fontSize: '12px',
    fontStyle: 'italic',
    margin: '0',
    padding: '10px 14px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)',
    textAlign: 'center' as any
  },

  // Containers list
  '.docker-containers-list': {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    padding: '12px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px'
  },
  '.docker-container-item': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '10px 14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)',
    transition: 'border-color 0.12s ease'
  },
  '.docker-container-item:hover': {
    borderColor: 'var(--border-strong)'
  },
  '.docker-container-info': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flex: '1',
    flexWrap: 'wrap'
  },
  '.docker-container-name': {
    fontSize: '13px',
    fontWeight: '500',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    color: 'var(--text-primary)'
  },
  '.docker-container-status': {
    fontSize: '10px',
    fontWeight: '600',
    padding: '3px 8px',
    borderRadius: '999px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    letterSpacing: '0.02em',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    textTransform: 'uppercase'
  },
  '.docker-container-status::before': {
    content: '""',
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'currentColor'
  },
  '.docker-container-status.running': {
    backgroundColor: 'rgba(46, 160, 67, 0.14)',
    color: 'rgb(46, 160, 67)',
    border: '1px solid rgba(46, 160, 67, 0.35)',
    boxShadow: '0 0 0 1px rgba(46, 160, 67, 0.06)'
  },
  '.docker-container-status.exited': {
    backgroundColor: 'rgba(120, 120, 120, 0.12)',
    color: 'var(--text-muted)',
    border: '1px solid var(--border-subtle)'
  },
  '.docker-container-ports': {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    padding: '2px 7px',
    backgroundColor: 'var(--bg-badge)',
    borderRadius: '4px',
    fontVariantNumeric: 'tabular-nums'
  },
  '.docker-container-endpoints': {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '5px',
    flexBasis: '100%',
    width: '100%',
    paddingTop: '3px'
  },
  '.docker-container-endpoint': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    minWidth: '0',
    padding: '5px 7px',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-badge)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '5px',
    cursor: 'copy',
    textAlign: 'left' as any
  },
  '.docker-container-endpoint:hover': {
    color: 'var(--text-primary)',
    borderColor: 'var(--border-strong)'
  },
  '.docker-container-endpoint-label': {
    flex: '0 0 28px',
    color: 'var(--accent)',
    fontSize: '10px',
    fontWeight: '700',
    letterSpacing: '0.04em'
  },
  '.docker-container-endpoint-value': {
    minWidth: '0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontSize: '11px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },
  '.docker-container-stop-btn': {
    fontSize: '11px',
    fontWeight: '500',
    padding: '5px 12px',
    color: 'var(--text-muted)',
    borderColor: 'var(--border-subtle)',
    transition: 'color 0.12s, border-color 0.12s, background-color 0.12s'
  },
  '.docker-container-stop-btn:hover:not(:disabled)': {
    color: 'var(--danger)',
    borderColor: 'rgba(248, 81, 73, 0.4)',
    backgroundColor: 'rgba(248, 81, 73, 0.06)'
  },

  // Runtime config form
  '.docker-runtime-form': {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    padding: '16px',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px'
  },
  '.docker-runtime-field': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  '.docker-runtime-field-label': {
    fontSize: '11px',
    fontWeight: '600',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  '.docker-runtime-rows': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  '.docker-runtime-row': {
    display: 'flex',
    gap: '6px'
  },
  '.docker-runtime-input': {
    flex: '1'
  },
  '.docker-runtime-remove-btn': {
    width: '30px',
    height: '30px',
    padding: '0',
    fontSize: '16px',
    lineHeight: '1',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--text-muted)',
    borderColor: 'var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    transition: 'color 0.12s, border-color 0.12s, background-color 0.12s'
  },
  '.docker-runtime-remove-btn:hover': {
    color: 'var(--danger)',
    borderColor: 'rgba(248, 81, 73, 0.4)',
    backgroundColor: 'rgba(248, 81, 73, 0.06)'
  },
  '.docker-runtime-add-btn': {
    alignSelf: 'flex-start',
    fontSize: '11px',
    fontWeight: '500',
    padding: '6px 12px',
    border: '1px dashed var(--border-strong)',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'color 0.12s, border-color 0.12s, background-color 0.12s'
  },
  '.docker-runtime-add-btn:hover': {
    color: 'var(--accent)',
    borderColor: 'var(--accent)',
    backgroundColor: 'rgba(0, 122, 204, 0.06)'
  },
  '.docker-runtime-actions': {
    display: 'flex',
    gap: '10px',
    marginTop: '8px',
    paddingTop: '14px',
    borderTop: '1px solid var(--border-subtle)',
    alignItems: 'center'
  },

  // Rebuild row
  '.docker-rebuild-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
    padding: '12px 14px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },
  '.docker-rebuild-hint': {
    fontSize: '12px',
    color: 'var(--text-muted)',
    flex: '1',
    minWidth: '200px',
    margin: '0',
    lineHeight: '1.5'
  },
  '.docker-remove-btn': {
    color: 'rgb(248, 81, 73)',
    borderColor: 'rgba(248, 81, 73, 0.3)',
    backgroundColor: 'transparent'
  },
  '.docker-remove-btn:hover': {
    backgroundColor: 'rgba(248, 81, 73, 0.08)',
    borderColor: 'rgba(248, 81, 73, 0.5)'
  }
})

// ===== Docker workspace redesign =====
css.add({
  '.page-docker .page-inner': {
    maxWidth: '1160px',
    padding: '36px 40px 72px'
  },
  '.docker-container-actions': {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    flex: '0 0 auto'
  },
  '.docker-container-restart-btn': {
    padding: '5px 12px',
    color: 'var(--accent)',
    borderColor: 'color-mix(in srgb, var(--accent) 38%, var(--border-subtle))',
    fontSize: '11px',
    fontWeight: 600
  },
  '.docker-container-restart-btn:hover': {
    backgroundColor: 'color-mix(in srgb, var(--accent) 8%, transparent)',
    borderColor: 'var(--accent)'
  },

  '.page-docker .docker-builder-card > span, .page-docker .docker-build-rail > span, .page-docker .docker-preview-card > span, .page-docker .docker-log-card > span, .page-docker .docker-config-block > span, .page-docker .docker-form-field > span, .page-docker .docker-preview-detail > span, .page-docker .docker-images-section > span, .page-docker .docker-images-toolbar-actions > span, .page-docker .docker-images-title-row > span, .page-docker .docker-image-card > span': {
    display: 'contents'
  },

  '.docker-hero': {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '24px'
  },

  '.docker-hero-icon': {
    width: '58px',
    height: '58px',
    flex: '0 0 58px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 12%, var(--bg-panel))',
    border: '1px solid color-mix(in srgb, var(--accent) 30%, var(--border-subtle))',
    borderRadius: '16px',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)'
  },

  '.docker-hero-copy': {
    minWidth: 0,
    flex: 1
  },

  '.docker-eyebrow, .docker-card-kicker': {
    display: 'block',
    fontSize: '10px',
    fontWeight: 700,
    lineHeight: 1.3,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'var(--text-faint)'
  },

  '.docker-hero .page-title': {
    margin: '2px 0 1px',
    fontSize: '27px',
    lineHeight: 1.2,
    letterSpacing: '-0.025em'
  },

  '.docker-hero .page-subtitle': {
    margin: 0,
    fontSize: '13px',
    lineHeight: 1.5
  },

  '.docker-hero-badges': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    justifyContent: 'flex-end'
  },

  '.docker-hero-badge, .docker-ready-pill': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    padding: '5px 10px',
    border: '1px solid color-mix(in srgb, var(--success) 32%, var(--border-subtle))',
    borderRadius: '999px',
    backgroundColor: 'color-mix(in srgb, var(--success) 9%, var(--bg-panel))',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 600,
    whiteSpace: 'nowrap'
  },

  '.docker-hero-badge.subtle': {
    borderColor: 'var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-faint)'
  },

  '.docker-status-dot': {
    width: '7px',
    height: '7px',
    display: 'inline-block',
    flex: '0 0 7px',
    borderRadius: '50%',
    backgroundColor: 'var(--success)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 15%, transparent)'
  },

  '.docker-workspace-grid': {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(280px, 340px)',
    gap: '18px',
    alignItems: 'start'
  },

  '.docker-builder-card, .docker-preview-card, .docker-log-card': {
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '14px',
    boxShadow: '0 8px 28px rgba(0,0,0,0.08)',
    overflow: 'hidden'
  },

  '.docker-card-heading': {
    minHeight: '66px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '15px 20px',
    borderBottom: '1px solid var(--border-subtle)',
    backgroundColor: 'color-mix(in srgb, var(--bg-panel-inset) 45%, var(--bg-panel))'
  },

  '.docker-card-title': {
    margin: '3px 0 0',
    color: 'var(--text-primary)',
    fontSize: '15px',
    lineHeight: 1.3,
    fontWeight: 650,
    letterSpacing: '-0.01em'
  },

  '.docker-card-title.small': {
    fontSize: '13px'
  },

  '.docker-card-step': {
    padding: '4px 8px',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-badge)',
    color: 'var(--text-faint)',
    fontSize: '10px',
    fontWeight: 600,
    whiteSpace: 'nowrap'
  },

  '.docker-config-block': {
    padding: '20px'
  },

  '.docker-config-block + .docker-config-block': {
    borderTop: '1px solid var(--border-subtle)'
  },

  '.docker-config-block.registry': {
    paddingBottom: '18px'
  },

  '.docker-config-heading': {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '11px',
    marginBottom: '15px'
  },

  '.docker-config-heading > div': {
    minWidth: 0
  },

  '.docker-config-number': {
    width: '27px',
    height: '27px',
    flex: '0 0 27px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid color-mix(in srgb, var(--accent) 36%, var(--border-subtle))',
    borderRadius: '8px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 9%, var(--bg-panel))',
    color: 'var(--accent)',
    fontSize: '9px',
    fontWeight: 750,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },

  '.docker-config-title': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '13px',
    lineHeight: 1.35,
    fontWeight: 650
  },

  '.docker-config-description': {
    margin: '2px 0 0',
    color: 'var(--text-faint)',
    fontSize: '11px',
    lineHeight: 1.45
  },

  '.docker-flavor-grid': {
    gap: '9px'
  },

  '.docker-flavor-card': {
    position: 'relative',
    padding: '13px',
    borderRadius: '10px',
    backgroundColor: 'color-mix(in srgb, var(--bg-panel-inset) 58%, var(--bg-panel))',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)'
  },

  '.docker-flavor-card:hover': {
    borderColor: 'color-mix(in srgb, var(--accent) 40%, var(--border-strong))',
    backgroundColor: 'var(--bg-panel-inset)'
  },

  '.docker-flavor-card.active': {
    borderColor: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 8%, var(--bg-panel))',
    boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--accent) 25%, transparent)'
  },

  '.docker-flavor-card.disabled, .docker-flavor-card.disabled:hover': {
    cursor: 'not-allowed',
    opacity: 0.58,
    borderColor: 'var(--border-subtle)',
    backgroundColor: 'var(--bg-panel-inset)',
    boxShadow: 'none'
  },

  '.docker-flavor-card.disabled .docker-flavor-icon, .docker-flavor-card.disabled.active .docker-flavor-icon': {
    color: 'var(--text-faint)',
    borderColor: 'var(--border-subtle)'
  },

  '.docker-flavor-card-header': {
    marginBottom: '7px',
    gap: '8px'
  },

  '.docker-flavor-icon': {
    width: '29px',
    height: '29px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '8px',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    maxHeight: 'calc(100vh - 40px)',
    overflowY: 'auto'
  },

  '.docker-flavor-card.active .docker-flavor-icon': {
    color: 'var(--accent)',
    borderColor: 'color-mix(in srgb, var(--accent) 28%, var(--border-subtle))'
  },

  '.docker-flavor-card-title': {
    fontSize: '12px'
  },

  '.docker-flavor-unavailable': {
    marginLeft: 'auto',
    padding: '3px 6px',
    color: 'var(--text-faint)',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '999px',
    fontSize: '8px',
    fontWeight: 700,
    letterSpacing: '0.04em',
    textTransform: 'uppercase'
  },

  '.docker-flavor-unavailable + .docker-radio': {
    display: 'none'
  },

  '.docker-flavor-card-desc': {
    paddingLeft: '37px',
    fontSize: '10px',
    lineHeight: 1.45,
    color: 'var(--text-faint)'
  },

  '.docker-radio': {
    width: '16px',
    height: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--border-strong)',
    borderRadius: '50%'
  },

  '.docker-radio.selected': {
    borderColor: 'var(--accent)'
  },

  '.docker-radio-dot': {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent)'
  },

  '.docker-form-row': {
    gap: '10px'
  },

  '.docker-cloudflare-grid': {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    gap: '10px'
  },

  '.docker-cloudflare-toggle': {
    marginLeft: 'auto',
    padding: '3px 0 3px 8px',
    flex: '0 0 auto',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    color: 'var(--text-faint)',
    cursor: 'pointer',
    fontSize: '9px',
    fontWeight: 700,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    userSelect: 'none',
    transition: 'color 160ms ease'
  },

  '.docker-cloudflare-toggle:hover': {
    color: 'var(--text-muted)'
  },

  '.docker-cloudflare-toggle.enabled': {
    color: 'var(--accent)'
  },

  '.docker-cloudflare-toggle input': {
    position: 'absolute',
    width: '1px',
    height: '1px',
    opacity: 0,
    pointerEvents: 'none'
  },

  '.docker-cloudflare-toggle-control': {
    width: '28px',
    height: '16px',
    padding: '2px',
    display: 'flex',
    alignItems: 'center',
    border: '1px solid var(--border-strong)',
    borderRadius: '999px',
    backgroundColor: 'var(--bg-panel-inset)',
    boxSizing: 'border-box',
    transition: 'border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease'
  },

  '.docker-cloudflare-toggle-knob': {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: 'var(--text-faint)',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.22)',
    transform: 'translateX(0)',
    transition: 'transform 160ms ease, background-color 160ms ease'
  },

  '.docker-cloudflare-toggle.enabled .docker-cloudflare-toggle-control': {
    borderColor: 'var(--accent)',
    backgroundColor: 'var(--accent)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--accent) 12%, transparent)'
  },

  '.docker-cloudflare-toggle.enabled .docker-cloudflare-toggle-knob': {
    backgroundColor: '#fff',
    transform: 'translateX(12px)'
  },

  '.docker-cloudflare-toggle:focus-within .docker-cloudflare-toggle-control': {
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent)'
  },

  '.docker-cloudflare-config-body': {
    paddingTop: '1px'
  },

  '.docker-cloudflare-disabled': {
    marginLeft: '38px',
    padding: '13px 15px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '9px',
    backgroundColor: 'color-mix(in srgb, var(--bg-panel-inset) 68%, transparent)',
    color: 'var(--text-muted)'
  },

  '.docker-cloudflare-disabled strong': {
    display: 'block',
    marginBottom: '3px',
    color: 'var(--text-secondary)',
    fontSize: '10px',
    fontWeight: 650
  },

  '.docker-cloudflare-disabled p': {
    margin: 0,
    color: 'var(--text-faint)',
    fontSize: '9px',
    lineHeight: 1.45
  },

  '.docker-cloudflare-field-wide': {
    gridColumn: '1 / -1'
  },

  '.docker-cloudflare-note': {
    margin: '10px 0 0 38px',
    color: 'var(--text-faint)',
    fontSize: '9px',
    lineHeight: 1.45
  },

  '.docker-form-field': {
    gap: '6px'
  },

  '.docker-form-field label, .docker-runtime-field-label': {
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 650,
    letterSpacing: '0.035em'
  },

  '.docker-form-field-small': {
    flexBasis: '135px'
  },

  '.docker-input': {
    minHeight: '36px',
    padding: '8px 10px',
    backgroundColor: 'color-mix(in srgb, var(--bg-editor) 82%, var(--bg-panel))',
    borderRadius: '8px',
    fontSize: '12px',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease'
  },

  '.docker-input:hover': {
    borderColor: 'var(--border-strong)'
  },

  '.docker-input:focus': {
    borderColor: 'var(--accent)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--accent) 14%, transparent)',
    backgroundColor: 'var(--bg-editor)'
  },

  '.docker-build-rail': {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    position: 'sticky',
    top: '18px'
  },

  '.docker-preview-card': {
    padding: '18px',
    backgroundImage: 'radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 48%)'
  },

  '.docker-preview-top': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px'
  },

  '.docker-ready-pill': {
    padding: '4px 8px',
    fontSize: '9px'
  },

  '.docker-ready-pill .docker-status-dot': {
    width: '6px',
    height: '6px',
    flexBasis: '6px',
    boxShadow: 'none'
  },

  '.docker-preview-icon': {
    width: '62px',
    height: '62px',
    margin: '24px auto 13px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--accent)',
    borderRadius: '17px',
    backgroundColor: 'color-mix(in srgb, var(--accent) 11%, var(--bg-panel-inset))',
    border: '1px solid color-mix(in srgb, var(--accent) 24%, var(--border-subtle))'
  },

  '.docker-preview-ref': {
    maxWidth: '100%',
    marginBottom: '18px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    textAlign: 'center',
    whiteSpace: 'nowrap',
    color: 'var(--text-primary)',
    fontSize: '14px',
    fontWeight: 650,
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },

  '.docker-preview-details': {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
    padding: '11px 0',
    borderTop: '1px solid var(--border-subtle)',
    borderBottom: '1px solid var(--border-subtle)'
  },

  '.docker-preview-detail': {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0
  },

  '.docker-preview-detail > span': {
    color: 'var(--text-faint)',
    fontSize: '9px',
    textTransform: 'uppercase',
    letterSpacing: '0.07em'
  },

  '.docker-preview-detail strong': {
    overflow: 'hidden',
    color: 'var(--text-primary)',
    fontSize: '11px',
    fontWeight: 600,
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.docker-build-btn': {
    minHeight: '36px',
    justifyContent: 'center',
    borderRadius: '8px',
    boxShadow: '0 4px 12px color-mix(in srgb, var(--accent) 20%, transparent)'
  },

  '.docker-build-btn-full': {
    width: '100%',
    marginTop: '14px'
  },

  '.docker-build-note': {
    margin: '9px 4px 0',
    color: 'var(--text-faint)',
    fontSize: '9px',
    lineHeight: 1.5,
    textAlign: 'center'
  },

  '.docker-log-card': {
    padding: '14px'
  },

  '.docker-log-header': {
    marginBottom: '10px'
  },

  '.docker-log-clear-btn': {
    padding: '3px 7px',
    color: 'var(--text-faint)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '5px',
    backgroundColor: 'transparent',
    fontSize: '9px'
  },

  '.docker-log-panel': {
    minHeight: '116px',
    maxHeight: '240px',
    padding: '12px',
    borderRadius: '9px',
    borderColor: '#2e3540',
    backgroundColor: '#0d1117',
    color: '#c9d1d9',
    fontSize: '10px',
    lineHeight: 1.55
  },

  '.docker-log-empty': {
    fontStyle: 'normal',
    color: '#687384'
  },

  '.docker-terminal-prompt': {
    color: '#3fb950',
    fontWeight: 700
  },

  '.docker-images-section': {
    marginTop: '30px',
    paddingTop: '26px',
    borderTop: '1px solid var(--border-subtle)'
  },

  '.docker-images-toolbar': {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '18px',
    marginBottom: '15px'
  },

  '.docker-images-heading-group': {
    minWidth: 0
  },

  '.docker-images-title-row': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '3px'
  },

  '.docker-images-title': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '19px',
    lineHeight: 1.3,
    fontWeight: 650,
    letterSpacing: '-0.02em'
  },

  '.docker-section-hint': {
    margin: '3px 0 0',
    fontSize: '11px'
  },

  '.docker-images-toolbar-actions': {
    display: 'flex',
    alignItems: 'center',
    gap: '9px'
  },

  '.docker-running-summary': {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 9px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-faint)',
    fontSize: '9px',
    whiteSpace: 'nowrap'
  },
  '.docker-running-summary.disconnected': {
    color: 'var(--text-faint)',
    backgroundColor: 'var(--bg-panel)',
    borderColor: 'var(--border-subtle)'
  },

  '.docker-running-summary strong': {
    color: 'var(--text-primary)',
    fontSize: '11px'
  },

  '.docker-running-summary .docker-status-dot': {
    width: '6px',
    height: '6px',
    flexBasis: '6px',
    boxShadow: 'none'
  },

  '.docker-refresh-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    padding: '7px 10px',
    fontSize: '10px'
  },

  '.docker-refresh-icon': {
    width: '11px',
    height: '11px',
    display: 'inline-block',
    border: '1.5px solid currentColor',
    borderRightColor: 'transparent',
    borderRadius: '50%',
    position: 'relative'
  },

  '.docker-refresh-icon::after': {
    content: '""',
    position: 'absolute',
    right: '-2px',
    top: '-1px',
    width: '4px',
    height: '4px',
    borderTop: '1.5px solid currentColor',
    transform: 'rotate(35deg)'
  },

  '.docker-refresh-icon.spinning': {
    animation: 'docker-spin 0.8s linear infinite'
  },

  '.docker-images-empty': {
    minHeight: '220px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '36px 20px',
    border: '1px dashed var(--border-strong)',
    borderRadius: '14px',
    backgroundColor: 'color-mix(in srgb, var(--bg-panel) 65%, transparent)',
    textAlign: 'center'
  },

  '.docker-images-empty-icon': {
    width: '54px',
    height: '54px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '12px',
    borderRadius: '15px',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-panel)',
    color: 'var(--text-faint)'
  },

  '.docker-images-empty h3': {
    margin: 0,
    color: 'var(--text-primary)',
    fontSize: '14px',
    fontWeight: 650
  },

  '.docker-images-empty p': {
    maxWidth: '390px',
    margin: '5px 0 14px',
    color: 'var(--text-faint)',
    fontSize: '11px',
    lineHeight: 1.5
  },

  '.docker-image-list': {
    gap: '9px'
  },

  '.docker-image-card': {
    borderRadius: '12px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.05)'
  },

  '.docker-image-card.expanded': {
    borderColor: 'color-mix(in srgb, var(--accent) 70%, var(--border-strong))',
    boxShadow: '0 12px 34px rgba(0,0,0,0.14), 0 0 0 1px color-mix(in srgb, var(--accent) 18%, transparent)'
  },

  '.docker-image-card-header': {
    minHeight: '72px',
    gap: '20px',
    padding: '12px 15px'
  },

  '.docker-image-identity': {
    minWidth: '220px',
    flex: '1 1 35%',
    display: 'flex',
    alignItems: 'center',
    gap: '11px'
  },

  '.docker-image-icon': {
    width: '38px',
    height: '38px',
    flex: '0 0 38px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRadius: '10px',
    color: 'var(--accent)',
    backgroundColor: 'color-mix(in srgb, var(--accent) 9%, var(--bg-panel-inset))',
    border: '1px solid color-mix(in srgb, var(--accent) 20%, var(--border-subtle))'
  },

  '.docker-image-running-dot': {
    width: '9px',
    height: '9px',
    position: 'absolute',
    top: '-3px',
    right: '-3px',
    border: '2px solid var(--bg-panel)',
    borderRadius: '50%',
    backgroundColor: 'var(--success)',
    boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 16%, transparent)',
    animation: 'docker-running-pulse 2s ease-in-out infinite'
  },

  '.docker-image-name-wrap': {
    minWidth: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '7px'
  },

  '.docker-image-name': {
    minWidth: 0,
    overflow: 'hidden',
    fontSize: '12px',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.docker-image-tag': {
    padding: '2px 6px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '5px',
    backgroundColor: 'var(--bg-badge)',
    color: 'var(--text-muted)',
    fontSize: '9px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },

  '.docker-image-metadata': {
    flex: '1 1 42%',
    display: 'grid',
    gridTemplateColumns: '0.7fr 1fr 1.15fr',
    gap: '18px'
  },

  '.docker-image-meta-item': {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },

  '.docker-image-meta-label': {
    color: 'var(--text-faint)',
    fontSize: '8px',
    fontWeight: 650,
    letterSpacing: '0.07em',
    textTransform: 'uppercase'
  },

  '.docker-image-meta-value': {
    overflow: 'hidden',
    color: 'var(--text-muted)',
    fontSize: '10px',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },

  '.docker-image-meta-value.mono': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },

  '.docker-image-manage': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '7px',
    minWidth: '70px',
    padding: '6px 8px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '7px',
    color: 'var(--text-faint)',
    backgroundColor: 'var(--bg-panel)',
    fontSize: '9px',
    fontWeight: 600
  },

  '.docker-image-card-header:hover .docker-image-manage, .docker-image-manage.open': {
    borderColor: 'color-mix(in srgb, var(--accent) 40%, var(--border-subtle))',
    color: 'var(--accent)'
  },

  '.docker-image-chevron': {
    width: '6px',
    height: '6px',
    margin: '-2px 0 0',
    borderRight: '1.5px solid currentColor',
    borderBottom: '1.5px solid currentColor',
    transform: 'rotate(45deg)',
    transition: 'transform 0.15s ease'
  },

  '.docker-image-manage.open .docker-image-chevron': {
    marginTop: '2px',
    transform: 'rotate(225deg)'
  },

  '.docker-image-expanded': {
    padding: '20px',
    gap: '22px',
    backgroundImage: 'linear-gradient(to bottom, color-mix(in srgb, var(--accent) 4%, transparent), transparent 160px)'
  },

  '.docker-action-error': {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '12px 14px',
    border: '1px solid color-mix(in srgb, var(--danger) 35%, transparent)',
    backgroundColor: 'color-mix(in srgb, var(--danger) 8%, var(--bg-panel))',
    borderRadius: '8px',
    borderLeft: '3px solid var(--danger)'
  },
  '.docker-action-error-icon': {
    flexShrink: '0',
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    backgroundColor: 'var(--danger)',
    color: '#fff',
    fontSize: '12px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '1px'
  },
  '.docker-action-error-body': {
    flex: '1',
    minWidth: '0',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  },
  '.docker-action-error-body strong': {
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--text-primary)',
    letterSpacing: '0.01em'
  },
  '.docker-action-error-body p': {
    margin: '0',
    fontSize: '12px',
    lineHeight: '1.5',
    color: 'var(--text-muted)',
    wordBreak: 'break-word'
  },
  '.docker-action-error-dismiss': {
    flexShrink: '0',
    width: '22px',
    height: '22px',
    padding: '0',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--text-muted)',
    fontSize: '16px',
    lineHeight: '1',
    cursor: 'pointer',
    borderRadius: '4px',
    transition: 'color 0.12s, background-color 0.12s'
  },
  '.docker-action-error-dismiss:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.docker-expanded-section': {
    minWidth: 0
  },

  '.docker-expanded-section + .docker-expanded-section': {
    paddingTop: '20px',
    borderTop: '1px solid var(--border-subtle)'
  },

  '.docker-expanded-section-heading': {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '12px',
    marginBottom: '10px'
  },

  '.docker-subsection-title': {
    margin: '2px 0 0',
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 650,
    textTransform: 'none',
    letterSpacing: 0
  },

  '.docker-subsection-title::before': {
    display: 'none'
  },

  '.docker-inline-empty': {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '13px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '9px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.docker-inline-empty-dot': {
    width: '9px',
    height: '9px',
    flex: '0 0 9px',
    borderRadius: '50%',
    border: '2px solid var(--text-faint)'
  },

  '.docker-inline-empty strong': {
    display: 'block',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 600
  },

  '.docker-inline-empty p': {
    margin: '2px 0 0',
    color: 'var(--text-faint)',
    fontSize: '9px'
  },

  '.docker-runtime-form': {
    gap: 0,
    padding: 0,
    overflow: 'hidden',
    borderRadius: '10px'
  },

  '.docker-auth-config': {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '16px',
    borderBottom: '1px solid var(--border-subtle)',
    backgroundColor: 'color-mix(in srgb, var(--bg-panel-inset) 48%, var(--bg-panel))'
  },

  '.docker-auth-heading': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '18px'
  },

  '.docker-auth-heading .docker-runtime-field-hint': {
    marginTop: '3px'
  },

  '.docker-auth-mode': {
    display: 'inline-flex',
    flex: '0 0 auto',
    gap: '3px',
    padding: '3px',
    border: '1px solid var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.docker-auth-mode-btn': {
    padding: '6px 9px',
    border: 0,
    borderRadius: '5px',
    backgroundColor: 'transparent',
    color: 'var(--text-faint)',
    fontSize: '9px',
    fontWeight: 600,
    cursor: 'pointer'
  },

  '.docker-auth-mode-btn:hover': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-hover)'
  },

  '.docker-auth-mode-btn.active': {
    color: '#fff',
    backgroundColor: 'var(--accent)',
    boxShadow: '0 2px 7px color-mix(in srgb, var(--accent) 25%, transparent)'
  },

  '.docker-auth-users': {
    display: 'flex',
    flexDirection: 'column',
    gap: '7px'
  },

  '.docker-auth-user-row': {
    display: 'grid',
    gridTemplateColumns: '24px minmax(0, 1fr) minmax(0, 1fr) 36px',
    alignItems: 'center',
    gap: '7px'
  },

  '.docker-auth-user-number': {
    width: '22px',
    height: '22px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    color: 'var(--text-faint)',
    backgroundColor: 'var(--bg-panel)',
    border: '1px solid var(--border-subtle)',
    fontSize: '9px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  },

  '.docker-auth-input': {
    minWidth: 0
  },

  '.docker-auth-footer': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingLeft: '31px'
  },

  '.docker-auth-anonymous': {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    border: '1px dashed var(--border-subtle)',
    borderRadius: '8px',
    backgroundColor: 'var(--bg-panel)'
  },

  '.docker-auth-anonymous .docker-status-dot': {
    flex: '0 0 7px',
    width: '7px',
    height: '7px'
  },

  '.docker-auth-anonymous strong': {
    display: 'block',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 600
  },

  '.docker-auth-anonymous p': {
    margin: '2px 0 0',
    color: 'var(--text-faint)',
    fontSize: '9px'
  },

  '.docker-runtime-grid': {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '18px',
    padding: '16px'
  },

  '.docker-runtime-primary, .docker-runtime-secondary': {
    display: 'flex',
    flexDirection: 'column',
    gap: '13px',
    minWidth: 0
  },

  '.docker-cloudflare-env-block': {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },

  '.docker-runtime-field-hint': {
    margin: 0,
    color: 'var(--text-faint)',
    fontSize: '9px',
    lineHeight: 1.45
  },

  '.docker-runtime-add-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 8px',
    fontSize: '9px',
    borderRadius: '6px'
  },

  '.docker-plus-icon': {
    width: '8px',
    height: '8px',
    position: 'relative'
  },

  '.docker-plus-icon::before, .docker-plus-icon::after': {
    content: '""',
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: '8px',
    height: '1px',
    backgroundColor: 'currentColor',
    transform: 'translate(-50%, -50%)'
  },

  '.docker-plus-icon::after': {
    transform: 'translate(-50%, -50%) rotate(90deg)'
  },

  '.docker-runtime-remove-btn': {
    width: '36px',
    height: '36px'
  },

  '.docker-remove-line': {
    width: '9px',
    height: '1px',
    backgroundColor: 'currentColor'
  },

  '.docker-runtime-actions': {
    gap: '8px',
    margin: 0,
    padding: '12px 16px',
    backgroundColor: 'color-mix(in srgb, var(--bg-panel-inset) 58%, var(--bg-panel))'
  },

  '.docker-runtime-actions p': {
    flex: 1,
    margin: 0,
    color: 'var(--text-faint)',
    fontSize: '9px',
    lineHeight: 1.4
  },

  '.docker-runtime-actions .btn-secondary': {
    padding: '7px 10px',
    fontSize: '10px'
  },

  '.docker-rebuild-row': {
    padding: '13px',
    borderRadius: '9px'
  },

  '.docker-rebuild-copy': {
    flex: 1,
    minWidth: '220px'
  },

  '.docker-rebuild-copy strong': {
    display: 'block',
    marginBottom: '2px',
    color: 'var(--text-muted)',
    fontSize: '10px',
    fontWeight: 600
  },

  '.docker-rebuild-hint': {
    minWidth: 0,
    fontSize: '9px',
    color: 'var(--text-faint)'
  }
})

css.mediaMaxWidth('900px', {
  '.page-docker .page-inner': {
    padding: '28px 24px 56px'
  },
  '.docker-workspace-grid': {
    gridTemplateColumns: '1fr'
  },
  '.docker-build-rail': {
    position: 'static',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr'
  },
  '.docker-image-metadata': {
    display: 'none'
  }
})

css.mediaMaxWidth('620px', {
  '.home-signin-card': {
    gridTemplateColumns: '42px minmax(0, 1fr)',
    alignItems: 'start',
    padding: '16px'
  },
  '.home-signin-icon': {
    width: '42px',
    height: '42px'
  },
  '.home-signin-btn': {
    gridColumn: '1 / -1',
    width: '100%'
  },
  '.page-docker .page-inner': {
    padding: '22px 16px 44px'
  },
  '.docker-hero': {
    alignItems: 'flex-start'
  },
  '.docker-hero-badges': {
    display: 'none'
  },
  '.docker-flavor-grid, .docker-build-rail, .docker-runtime-grid, .docker-cloudflare-grid': {
    gridTemplateColumns: '1fr'
  },
  '.docker-auth-heading': {
    alignItems: 'stretch',
    flexDirection: 'column'
  },
  '.docker-auth-mode': {
    alignSelf: 'stretch'
  },
  '.docker-auth-mode-btn': {
    flex: 1
  },
  '.docker-auth-user-row': {
    gridTemplateColumns: '24px minmax(0, 1fr) 36px'
  },
  '.docker-auth-user-row .docker-auth-input[type="password"]': {
    gridColumn: '2 / 3'
  },
  '.docker-auth-user-row .docker-runtime-remove-btn': {
    gridColumn: '3 / 4',
    gridRow: '1 / 3'
  },
  '.docker-form-row, .docker-images-toolbar': {
    flexDirection: 'column',
    alignItems: 'stretch'
  },
  '.docker-form-field-small': {
    flexBasis: 'auto'
  },
  '.docker-images-toolbar-actions': {
    justifyContent: 'space-between'
  },
  '.docker-image-card-header': {
    gap: '10px'
  },
  '.docker-image-identity': {
    minWidth: 0
  },
  '.docker-image-manage': {
    minWidth: '34px',
    width: '34px',
    overflow: 'hidden',
    color: 'transparent',
    gap: 0
  },
  '.docker-image-chevron': {
    color: 'var(--text-muted)'
  },
  '.docker-runtime-actions': {
    alignItems: 'stretch',
    flexDirection: 'column'
  }
})

css.keyframe('package-pulse', {
  '0%': { opacity: '1' },
  '50%': { opacity: '0.3' },
  '100%': { opacity: '1' }
})

css.keyframe('docker-spin', {
  '0%': { transform: 'rotate(0deg)' },
  '100%': { transform: 'rotate(360deg)' }
})

css.keyframe('docker-running-pulse', {
  '0%, 100%': { boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 16%, transparent)' },
  '50%': { boxShadow: '0 0 0 5px color-mix(in srgb, var(--success) 5%, transparent)' }
})

// Inject styles into document
css.inject('app-styles')

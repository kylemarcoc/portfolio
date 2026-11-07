/* All service calls are local simulations; uploads never leave this browser. */
export function mountSanitiserPrototype(root) {
  const query = (selector) => root.querySelector(selector);
  const main = query('#main');
  const timers = new Map();
  let disposed = false;

  function schedule(callback, delay) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      callback();
    }, delay);
    timers.set(timer, callback);
    return timer;
  }

  function cancelTimer(timer) {
    clearTimeout(timer);
    timers.delete(timer);
  }

  const icons = {
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    back: '<path d="M19 12H5m5-5-5 5 5 5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
    replace: '<path d="M4 7h14m-4-4 4 4-4 4M20 17H6m4-4-4 4 4 4"/>',
    redact: '<path d="m15 4 5 5-9 9H6l-3-3L15 4Z"/><path d="m10 9 5 5M10 20h11"/>',
    file: '<path d="M14 3H5v18h14V8l-5-5Z"/><path d="M14 3v6h5M8 13h8M8 17h5"/>',
    upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    scan: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10"/>',
    refresh: '<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  const icon = (name) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.file}</svg>`;
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
    );
  const fixture = [
    {
      id: 'name',
      category: 'Personal',
      type: 'Full name',
      value: 'Amelia Bennett',
      anonymisationValue: '[PERSON_01]',
      redactionValue: '[REDACTED]',
      line: 'Client details · row 1',
      confidence: 99,
    },
    {
      id: 'email',
      category: 'Contact',
      type: 'Email address',
      value: 'amelia.bennett@example.com',
      anonymisationValue: '[EMAIL_01]',
      redactionValue: '[REDACTED]',
      line: 'Client details · row 2',
      confidence: 99,
    },
    {
      id: 'phone',
      category: 'Contact',
      type: 'Phone number',
      value: '+44 7700 900 123',
      anonymisationValue: '[PHONE_01]',
      redactionValue: '[REDACTED]',
      line: 'Client details · row 3',
      confidence: 98,
    },
    {
      id: 'address',
      category: 'Contact',
      type: 'Postal address',
      value: '24 Willow Lane, London',
      anonymisationValue: '[ADDRESS_01]',
      redactionValue: '[REDACTED]',
      line: 'Client details · row 4',
      confidence: 96,
    },
    {
      id: 'reference',
      category: 'Identifier',
      type: 'Client reference',
      value: 'NB-2048-731',
      anonymisationValue: '[CLIENT_ID_01]',
      redactionValue: '[REDACTED]',
      line: 'Client details · row 5',
      confidence: 97,
    },
    {
      id: 'birth',
      category: 'Personal',
      type: 'Date of birth',
      value: '14 March 1990',
      anonymisationValue: '[DATE_01]',
      redactionValue: '[REDACTED]',
      line: 'Client details · row 6',
      confidence: 98,
    },
  ];
  const state = {
    step: 0,
    mode: 'anonymisation',
    sessionId: null,
    file: null,
    fileId: null,
    fileUrl: null,
    sample: false,
    findings: [],
    selected: null,
    filter: 'all',
    query: '',
    error: '',
    busy: false,
    zoom: 100,
    nativeViewer: false,
    confirmed: false,
    approved: false,
    receiptId: null,
    validationId: 0,
  };
  let toastTimer;

  function announce(message) {
    query('#announcement').textContent = message;
  }

  function toast(message) {
    const node = query('#toast');
    node.textContent = message;
    node.hidden = false;
    cancelTimer(toastTimer);
    toastTimer = schedule(() => {
      node.hidden = true;
    }, 3500);
    announce(message);
  }

  function errorMarkup() {
    return state.error ? `<div class="error" role="alert">${escape(state.error)}</div>` : '';
  }

  function focusMain() {
    main.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateSteps() {
    query('#steps').innerHTML = ['Choose mode', 'Upload document', 'Review findings', 'Approval']
      .map(
        (label, index) =>
          `<li class="${index === state.step ? 'active' : index < state.step ? 'complete' : ''}" ${index === state.step ? 'aria-current="step"' : ''}><span class="step-number">${index < state.step ? icon('check') : `0${index + 1}`}</span><span>${label}</span></li>`,
      )
      .join('');
  }

  function render(moveFocus = false) {
    if (moveFocus) {
      cancelTimer(toastTimer);
      query('#toast').hidden = true;
    }
    updateSteps();
    main.innerHTML = state.approved
      ? successView()
      : [modeView, uploadView, reviewView, approvalView][state.step]();
    bindView();
    if (moveFocus) focusMain();
  }

  function modeView() {
    return `<section class="setup">
      <div class="setup-intro"><div class="eyebrow">SHARE THE DOCUMENT. KEEP THE PRIVACY.</div>
        <h1>A little less sensitive.<br />A lot more shareable.</h1>
        <p>Make room for collaboration, without the sensitive details.<br />Choose how you’d like to sanitise your document.</p>
      </div>
      ${errorMarkup()}
      <fieldset class="mode-grid" ${state.busy ? 'disabled' : ''}><legend class="sr-only">Select a sanitisation mode</legend>
        <label class="mode-card"><input type="radio" name="mode" value="anonymisation" ${state.mode === 'anonymisation' ? 'checked' : ''} />
          <span class="mode-icon">${icon('replace')}</span><h2>Anonymisation</h2>
          <p>Replace sensitive details with consistent placeholders.<br />Keep the context, protect the identity.</p>
          <span class="example"><span class="example-original">Amelia Bennett</span>${icon('arrow')}<span class="example-result">[PERSON_01]</span></span>
          <span class="mode-note">${icon('file')}Useful for research, testing and collaboration</span>
        </label>
        <label class="mode-card"><input type="radio" name="mode" value="redaction" ${state.mode === 'redaction' ? 'checked' : ''} />
          <span class="mode-icon">${icon('redact')}</span><h2>Redaction</h2>
          <p>Remove sensitive details from the document.<br />Leave a clear black mark in their place.</p>
          <span class="example"><span class="example-original">Amelia Bennett</span>${icon('arrow')}<span class="redacted-example" aria-label="Blacked out text"></span></span>
          <span class="mode-note">${icon('shield')}Useful for external sharing and disclosure</span>
        </label>
      </fieldset>
      <div class="setup-actions"><button class="btn btn-text" data-action="sample" ${state.busy ? 'disabled' : ''}>${icon('file')}Try with a sample PDF</button>
        <button class="btn btn-primary" data-action="create" ${state.busy ? 'disabled' : ''}>${state.busy ? '<span class="spinner" aria-hidden="true"></span> Creating demo session…' : `Continue with ${state.mode} ${icon('arrow')}`}</button>
      </div>
      <div class="trust-strip"><span>${icon('lock')}Local file preview</span><span>${icon('scan')}Review every finding</span><span>${icon('check')}You’re in control</span></div>
    </section>`;
  }

  function sessionBar() {
    return `<div class="session-bar"><span>DEMO SESSION <code>${escape(state.sessionId)}</code></span><span class="pill green">${icon(state.mode === 'redaction' ? 'redact' : 'replace')}${state.mode === 'redaction' ? 'Redaction' : 'Anonymisation'}</span></div>`;
  }

  function uploadView() {
    if (state.busy && state.fileId) {
      return `<section class="loading-view" aria-busy="true"><span class="spinner" aria-hidden="true"></span><div class="eyebrow" style="justify-content:center;margin-top:30px">GETTING THE DETAILS RIGHT</div><h1>Looking a little closer.</h1><p>Simulating document analysis and collecting findings.<br />You’ll review them before anything is approved.</p><div class="loading-track"><span></span></div><span class="field-hint">${escape(state.file.name)} · demo analysis</span></section>`;
    }
    return `<section class="setup upload-shell">${sessionBar()}
      <div class="setup-intro"><div class="eyebrow">A FRESH START FOR YOUR DOCUMENT</div><h1>Let’s bring your PDF in.</h1><p>Upload a document, then take a closer look at the details that need your attention.</p></div>
      ${errorMarkup()}
      <div class="dropzone" id="dropzone"><span class="upload-symbol">${icon('upload')}</span><h2>Drop your PDF right here</h2><p>or choose a file from your device</p><button class="btn" data-action="browse" ${state.busy ? 'disabled' : ''}>${icon('plus')}Browse files</button><input class="sr-only" type="file" id="pdf-input" accept=".pdf,application/pdf" aria-label="Choose a PDF document" ${state.busy ? 'disabled' : ''} /><div class="file-note">PDF documents only · up to 20 MB</div></div>
      ${state.file ? `<div class="file-card"><span class="file-icon">${icon('file')}</span><div class="file-name"><strong>${escape(state.file.name)}</strong><span>${formatSize(state.file.size)} · ${state.sample ? 'Sample document' : 'Local preview'} · Ready to analyse</span></div><button class="icon-btn" data-action="remove-file" aria-label="Remove selected PDF" ${state.busy ? 'disabled' : ''}>${icon('close')}</button></div>` : ''}
      <div class="callout">${icon('info')}<span>This is a local prototype. Your PDF is not uploaded to a server. Findings are sample data and are not extracted from your document.</span></div>
      <div class="setup-actions"><button class="btn btn-text" data-action="back-mode" ${state.busy ? 'disabled' : ''}>${icon('back')}Change mode</button><button class="btn btn-primary" data-action="analyse" ${!state.file || state.busy ? 'disabled' : ''}>${state.busy ? '<span class="spinner" aria-hidden="true"></span> Simulating upload…' : `Upload & analyse ${icon('arrow')}`}</button></div>
      ${!state.file ? '<div style="text-align:center;margin-top:20px"><button class="btn btn-text" data-action="load-sample">Use the sample PDF instead</button></div>' : ''}
    </section>`;
  }

  function formatSize(bytes) {
    return bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  function filteredFindings() {
    return state.findings.filter(
      (finding) =>
        (state.filter !== 'unselected' || finding.status === 'unselected') &&
        `${finding.value} ${finding.type}`.toLowerCase().includes(state.query.toLowerCase()),
    );
  }

  function isIncluded(finding) {
    return finding.status === 'selected';
  }

  function findingsMarkup() {
    const filtered = filteredFindings();
    if (!filtered.length)
      return `<div class="empty-state">${icon('check')}<strong>${state.findings.length ? 'All clear in this view.' : 'No sample findings returned.'}</strong>${state.findings.length ? 'Try another search or switch to all findings.' : 'You can rescan or continue to approval.'}</div>`;
    return filtered
      .map(
        (finding) =>
          `<button class="finding" data-finding="${finding.id}" aria-pressed="${finding.id === state.selected}"><span class="finding-top"><span class="finding-category"><span class="category-dot"></span>${escape(finding.type)}</span><span>p. 1</span></span><strong>${escape(finding.value)}</strong><span class="finding-bottom"><span>${escape(finding.category)}</span><span>${finding.status[0].toUpperCase()}${finding.status.slice(1)}</span></span></button>`,
      )
      .join('');
  }

  function hasUnsaved() {
    return state.findings.some((finding) => finding.draft !== finding.replacement);
  }

  function reviewView() {
    const selected = state.findings.filter((finding) => finding.status === 'selected').length;
    const excluded = state.findings.filter((finding) => finding.status === 'excluded').length;
    const unselected = state.findings.filter((finding) => finding.status === 'unselected').length;
    return `<section class="workspace"><div class="workspace-heading"><div><div class="eyebrow">A SECOND LOOK, BEFORE YOU SHARE</div><h1>Review findings</h1><p>${state.findings.length} sample findings. Take a look, make it yours, then move forward.</p></div><div class="workspace-meta"><code>${escape(state.sessionId)}</code><span class="pill green">${icon(state.mode === 'redaction' ? 'redact' : 'replace')}${state.mode === 'redaction' ? 'Redaction' : 'Anonymisation'}</span></div></div>
      <div class="review-banner">${icon('info')}<span>${state.sample ? 'Sample document and sample findings.' : 'Your PDF is shown locally. These are sample findings, not an analysis of your PDF.'} Session, analysis, rescan and approval APIs are simulated.</span></div>
      ${errorMarkup()}
      <div class="review-grid" aria-busy="${state.busy}">
        <section class="panel"><div class="panel-heading"><h2>Findings</h2><span class="count">${state.findings.length} detected</span></div>
          <div class="findings-tools"><div class="search">${icon('search')}<input id="finding-search" type="search" placeholder="Search findings…" aria-label="Search findings" value="${escape(state.query)}" /></div><div class="filter-tabs" aria-label="Filter findings"><button data-filter="all" aria-pressed="${state.filter === 'all'}">All findings</button><button data-filter="unselected" aria-pressed="${state.filter === 'unselected'}">Unselected · ${unselected}</button></div></div>
          <div class="findings-list" id="findings-list" aria-label="Document findings">${findingsMarkup()}</div>
          <div class="findings-actions"><button class="btn" data-action="rescan" ${state.busy || hasUnsaved() ? 'disabled' : ''}>${state.busy ? '<span class="spinner" aria-hidden="true"></span> Rescanning…' : `${icon('refresh')}Rescan document`}</button><button class="btn btn-primary" data-action="proceed" ${state.busy || hasUnsaved() ? 'disabled' : ''}>Proceed to approval ${icon('arrow')}</button><p id="review-progress">${hasUnsaved() ? 'Save your edits before continuing.' : `${selected} selected · ${excluded} excluded · ${unselected} unselected`}</p></div>
        </section>
        <section class="panel viewer" aria-label="PDF document viewer"><div class="viewer-toolbar"><div class="viewer-file">${icon('file')}<span title="${escape(state.file.name)}">${escape(state.file.name)}</span></div><div class="viewer-controls"><button class="icon-btn" data-action="zoom-out" aria-label="Zoom out" ${!state.sample || state.nativeViewer || state.zoom <= 75 ? 'disabled' : ''}>${icon('minus')}</button><span class="zoom-level">${!state.sample || state.nativeViewer ? 'PDF' : `${state.zoom}%`}</span><button class="icon-btn" data-action="zoom-in" aria-label="Zoom in" ${!state.sample || state.nativeViewer || state.zoom >= 150 ? 'disabled' : ''}>${icon('plus')}</button></div></div>
          <div class="document-scroll" id="document-scroll">${!state.sample || state.nativeViewer ? `<iframe class="pdf-frame" title="PDF preview: ${escape(state.file.name)}" src="${escape(state.fileUrl)}#page=1&view=FitH"></iframe>` : paperView()}</div>
          <div class="viewer-footer"><span>${state.sample && !state.nativeViewer ? 'Interactive preview reflects selected findings · source PDF unchanged' : `${state.sample ? 'Page 1 of 1' : 'Original document'} · unchanged`}</span>${state.sample ? `<button class="btn btn-text" data-action="toggle-viewer">${state.nativeViewer ? 'Interactive highlights' : 'View actual PDF'} ${icon('arrow')}</button>` : `<a href="${escape(state.fileUrl)}" target="_blank" rel="noopener">Open PDF in a new tab</a>`}</div>
        </section>
        <section class="panel editor" aria-label="Finding editor" id="editor">${editorView()}</section>
      </div>
      <button class="btn btn-text" data-action="back-upload" style="margin-top:18px" ${state.busy || hasUnsaved() ? 'disabled' : ''}>${icon('back')}Back to upload</button>
    </section>`;
  }

  function mark(id) {
    const original = fixture.find((finding) => finding.id === id);
    const finding = state.findings.find((item) => item.id === id);
    if (!finding) return escape(original.value);
    const applied = finding.status === 'selected';
    const redacted = applied && state.mode === 'redaction';
    const anonymised = applied && state.mode === 'anonymisation';
    const excluded = finding.status === 'excluded';
    const visibleValue = redacted
      ? '[REDACTED]'
      : anonymised
        ? finding.anonymisationValue
        : finding.value;
    const accessibleName = redacted
      ? `Select redacted ${finding.type}`
      : anonymised
        ? `Review ${finding.type}: ${visibleValue}`
        : `Review ${finding.type}: ${finding.value}`;
    return `<button class="mark ${finding.id === state.selected ? 'selected' : ''} ${applied ? 'applied' : ''} ${redacted ? 'redacted' : ''} ${excluded ? 'excluded' : ''}" data-finding="${id}" aria-label="${escape(accessibleName)}">${escape(visibleValue)}</button>`;
  }

  function paperView() {
    return `<article class="paper" style="zoom:${state.zoom / 100}" aria-label="Interactive sample PDF page">
      <div class="paper-header"><div class="paper-logo">northbrook<span style="color:#90a275">.</span><small>ADVISORY & PARTNERS</small></div><span class="paper-confidential">Sample · Confidential</span></div>
      <h2>Client engagement letter</h2><div class="paper-subtitle">PRIVATE & CONFIDENTIAL · 06 NOVEMBER 2026</div>
      <h3>01 / An introduction</h3><p>Thank you for choosing Northbrook Advisory. This letter outlines our proposed engagement and records the client information supplied for our initial consultation.</p>
      <h3>02 / Client details</h3><table aria-label="Sample client details"><tbody>
        <tr><td>Full name</td><td>${mark('name')}</td></tr><tr><td>Email address</td><td>${mark('email')}</td></tr><tr><td>Telephone</td><td>${mark('phone')}</td></tr><tr><td>Postal address</td><td>${mark('address')}</td></tr><tr><td>Client reference</td><td>${mark('reference')}</td></tr><tr><td>Date of birth</td><td>${mark('birth')}</td></tr>
      </tbody></table><h3>03 / Scope of engagement</h3><p>We will prepare an independent assessment and provide recommendations based on the information made available to us. All working materials will be treated as confidential.</p><p>Please review the details above before this document is shared with anyone outside the engagement team.</p>
      <div class="paper-footer"><span>NORTHBROOK ADVISORY · FICTIONAL SAMPLE DOCUMENT</span><span>01</span></div>
    </article>`;
  }

  function editorView() {
    const finding = state.findings.find((item) => item.id === state.selected);
    if (!finding)
      return `<div class="panel-heading"><h2>Finding details</h2>${icon('scan')}</div><div class="empty-state">${icon('scan')}<strong>Nothing selected.</strong>Select a finding to review its value and location.</div>`;
    return `<div class="panel-heading"><h2>Finding details</h2><span class="count">${state.findings.indexOf(finding) + 1} of ${state.findings.length}</span></div>
      <form id="finding-form" class="editor-body"><div class="editor-category"><span class="category-dot"></span>${escape(finding.type)}</div>
        <div class="field"><span class="field-label">Selection</span><div class="editor-status-actions"><button class="btn ${finding.status === 'selected' ? 'btn-primary' : ''}" type="submit" aria-describedby="selection-hint" aria-pressed="${finding.status === 'selected'}" ${state.busy ? 'disabled' : ''}>${finding.status === 'selected' ? 'Selected' : 'Unselected'}</button><button class="btn ${finding.status === 'excluded' ? 'btn-primary' : ''}" type="button" data-action="exclude-finding" aria-describedby="selection-hint" aria-pressed="${finding.status === 'excluded'}" ${state.busy ? 'disabled' : ''}>${finding.status === 'excluded' ? 'Excluded' : 'Exclude'}</button></div><p class="field-hint" id="selection-hint">Save edits and toggle Selected or Unselected. Selected applies the saved value in the interactive sample preview; Unselected shows the original. Excluded keeps the original in the plan.</p></div>
        <div class="field"><span class="field-label">Original value</span><div class="original-value">${escape(finding.value)}</div></div>
        <div class="field"><label for="replacement">${state.mode === 'redaction' ? 'Redaction value' : 'Anonymisation value'}</label><textarea id="replacement" maxlength="120" aria-describedby="replacement-hint" ${state.busy ? 'disabled' : ''}>${escape(finding.draft)}</textarea><p class="field-hint" id="replacement-hint">${state.mode === 'redaction' ? 'Saved as the redaction value. Selecting this finding masks it in the interactive sample preview. The updated PDF download applies it to the built-in sample only.' : 'Saved as the anonymisation value. Selecting this finding replaces it in the interactive sample preview. The updated PDF download applies it to the built-in sample only.'}</p></div>
        <div class="field"><span class="field-label">Location in document</span><div class="location">${icon('pin')}<span>Page 1<small>${escape(finding.line)}${state.sample ? '' : ' · sample location'}</small></span></div><div class="confidence-row"><span>Sample detection confidence</span><strong>${finding.confidence}%</strong></div><div class="confidence-track"><span style="width:${finding.confidence}%"></span></div></div>
      </form><div class="editor-note">${icon('info')}<span>Selected findings apply their saved value in the interactive sample preview. Unselected and excluded findings show the original. The original file stays unchanged; updated-PDF export is for the built-in sample only.</span></div>`;
  }

  function approvalView() {
    const selected = state.findings.filter(isIncluded);
    const excluded = state.findings.filter((finding) => finding.status === 'excluded').length;
    const unselected = state.findings.filter((finding) => finding.status === 'unselected').length;
    return `<section class="setup">${sessionBar()}<div class="setup-intro"><div class="eyebrow">ONE LAST LOOK</div><h1>Ready for your approval.</h1><p>Check the proposed changes and confirm the demo review plan.</p></div>${errorMarkup()}
      <div class="approval-layout"><section class="panel approval-card"><h2>The details, taken care of.</h2><p>${escape(state.file.name)} · ${state.mode}</p><div class="summary-grid"><div><strong>${selected.length}</strong><span>To ${state.mode === 'redaction' ? 'redact' : 'anonymise'}</span></div><div><strong>${excluded}</strong><span>Excluded</span></div><div><strong>${unselected}</strong><span>Unselected</span></div></div>
      ${state.findings.length ? state.findings.map((finding) => `<div class="approval-item"><span class="category-dot"></span><div><strong>${escape(finding.value)}</strong><small>${escape(finding.type)} · Page 1 · ${escape(finding.status)}</small></div><span class="replacement">${finding.status === 'selected' ? escape(finding.replacement) : finding.status === 'excluded' ? 'Keep original' : 'Unselected'}</span></div>`).join('') : '<div class="empty-state">No sample findings were returned. This does not establish that a real PDF is free of sensitive information.</div>'}
      <button class="btn btn-text" data-action="back-review" style="margin-top:16px" ${state.busy ? 'disabled' : ''}>${icon('back')}Back to findings</button></section>
      <aside class="panel approval-card"><span class="mode-icon">${icon('shield')}</span><h2>You’re in control.</h2><p>${unselected ? `${unselected} finding${unselected === 1 ? ' is' : 's are'} unselected. Return to the review page or acknowledge them below.` : 'Your proposed changes are ready for a final check.'}</p>
      <div class="callout">${icon('info')}<span>Approval creates a review plan. The updated PDF export applies selected values to the fictional sample only; it does not sanitise uploaded documents or certify a safe-to-share file.</span></div>
      <label class="check-label"><input id="approve-check" type="checkbox" ${state.confirmed ? 'checked' : ''} ${state.busy ? 'disabled' : ''} /><span>I have checked the proposed changes${unselected ? ', including unselected findings,' : ''} and approve this demo plan.</span></label>
      <button class="btn btn-primary full-width" data-action="approve" ${!state.confirmed || state.busy ? 'disabled' : ''}>${state.busy ? '<span class="spinner" aria-hidden="true"></span> Approving…' : `Approve demo plan ${icon('arrow')}`}</button></aside></div></section>`;
  }

  function successView() {
    return `<section class="success-view"><div class="success-icon">${icon('check')}</div><div class="eyebrow" style="justify-content:center">ALL SET FOR THE NEXT STEP</div><h1>Demo plan approved.</h1><p>Your review decisions are ready to download.<br />The source PDF remains unchanged.</p>${errorMarkup()}<div class="callout">${icon('info')}<span>${state.sample ? 'Download an updated copy of the fictional sample PDF with selected values replaced. Uploaded PDFs are not modified because their findings are simulated.' : 'This uploaded PDF uses simulated findings, so the prototype cannot safely apply them to the document. You can download the review plan while real PDF analysis and editing are unavailable.'}</span></div><div class="success-actions"><button class="btn btn-primary" data-action="download-updated-pdf" ${state.sample ? '' : 'disabled'}>${icon('download')}Download updated PDF</button><button class="btn" data-action="download">${icon('download')}Download review plan</button>${state.error ? `<button class="btn" data-action="back-review">${icon('back')}Review values</button>` : ''}<button class="btn" data-action="restart">Start a new session ${icon('arrow')}</button></div>${!state.sample ? '<p class="field-hint">Updated PDF download is available for the built-in sample only.</p>' : ''}<p class="field-hint" style="margin-top:24px">Demo reference: ${escape(state.receiptId)}</p></section>`;
  }

  // API boundary: substitute a backend adapter here when integrating the design.
  // The prototype never sends the file or finding values over the network.
  async function simulatedRequest(result, delay = 850) {
    const fail = query('#fail-request');
    const shouldFail = fail.checked;
    fail.checked = false;
    await new Promise((resolve) => schedule(resolve, delay));
    if (disposed) throw new Error('The demo session has ended.');
    if (shouldFail)
      throw new Error('The simulated request failed. Your work is still here. Please try again.');
    return typeof result === 'function' ? result() : result;
  }

  const mockApi = {
    createSession: (mode) =>
      simulatedRequest(() => ({
        sessionId: `demo-${mode === 'redaction' ? 'red' : 'anon'}-${crypto.randomUUID().slice(0, 8)}`,
      })),
    upload: (sessionId, file) =>
      simulatedRequest(() => {
        if (!sessionId || !file) throw new Error('Choose a mode and a PDF before continuing.');
        return { fileId: `file-${crypto.randomUUID().slice(0, 8)}` };
      }),
    analyse: () =>
      simulatedRequest(() => {
        const empty = query('#empty-findings');
        const findings = empty.checked
          ? []
          : fixture.map((finding) => ({
              ...finding,
              replacement:
                state.mode === 'redaction' ? finding.redactionValue : finding.anonymisationValue,
            }));
        empty.checked = false;
        return { findings };
      }, 1600),
    approve: () =>
      simulatedRequest(() => ({ receiptId: `demo-approved-${crypto.randomUUID().slice(0, 8)}` })),
  };

  async function createSession(withSample) {
    if (state.busy) return;
    state.busy = true;
    state.error = '';
    render();
    announce('Creating a simulated session.');
    try {
      const result = await mockApi.createSession(state.mode);
      if (disposed) return;
      state.sessionId = result.sessionId;
      state.step = 1;
      if (withSample) setFile(samplePdf(), true);
      announce('Demo session created. Upload a PDF to continue.');
    } catch (error) {
      if (disposed) return;
      state.error = error.message;
    }
    state.busy = false;
    render(true);
  }

  function releaseFile() {
    state.validationId += 1;
    if (state.fileUrl) URL.revokeObjectURL(state.fileUrl);
    state.file = null;
    state.fileUrl = null;
    state.fileId = null;
    state.findings = [];
    state.selected = null;
    state.sample = false;
    state.nativeViewer = false;
    state.confirmed = false;
  }

  function setFile(file, sample = false) {
    releaseFile();
    state.file = file;
    state.sample = sample;
    state.fileUrl = URL.createObjectURL(file);
    state.error = '';
    state.zoom = 100;
    state.filter = 'all';
    state.query = '';
  }

  async function acceptFile(file) {
    if (!file || state.busy) return;
    const requestId = ++state.validationId;
    state.error = '';
    if (!/\.pdf$/i.test(file.name)) state.error = 'Please choose a PDF document (.pdf).';
    else if (file.size > 20 * 1024 * 1024)
      state.error = 'This PDF is larger than 20 MB. Please choose a smaller document.';
    else {
      try {
        const header = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
        if (disposed || requestId !== state.validationId || state.busy || state.step !== 1) return;
        if (header !== '%PDF-')
          state.error =
            'This file does not appear to be a PDF. Please choose a valid PDF document.';
        else setFile(file);
      } catch {
        if (disposed) return;
        state.error = 'This file could not be read. Please choose the PDF again.';
      }
    }
    render();
    announce(state.error || `${file.name} is ready to analyse.`);
  }

  function mergeFindings(incoming) {
    const previous = new Map(state.findings.map((finding) => [finding.id, finding]));
    state.findings = incoming.map(
      (finding) =>
        previous.get(finding.id) || {
          ...finding,
          replacement:
            state.mode === 'redaction' ? finding.redactionValue : finding.anonymisationValue,
          draft: state.mode === 'redaction' ? finding.redactionValue : finding.anonymisationValue,
          status: 'unselected',
        },
    );
    if (!state.findings.some((finding) => finding.id === state.selected))
      state.selected = state.findings[0]?.id || null;
  }

  async function analyse(rescan = false) {
    if (state.busy || !state.sessionId || !state.file || hasUnsaved()) return;
    state.busy = true;
    state.error = '';
    render();
    announce(rescan ? 'Rescanning the sample findings.' : 'Simulating document upload.');
    try {
      if (!state.fileId) {
        const result = await mockApi.upload(state.sessionId, state.file);
        state.fileId = result.fileId;
        render(true);
      }
      announce('Simulating document analysis.');
      const result = await mockApi.analyse();
      if (disposed) return;
      mergeFindings(result.findings);
      state.step = 2;
      state.confirmed = false;
      announce(`${state.findings.length} sample findings returned. Review findings is ready.`);
      if (rescan) toast('Demo rescan complete. Saved edits were retained for matching findings.');
    } catch (error) {
      if (disposed) return;
      state.error = error.message;
    }
    state.busy = false;
    render(true);
  }

  function bindView() {
    main
      .querySelectorAll('[data-action]')
      .forEach((button) => button.addEventListener('click', () => action(button.dataset.action)));
    main.querySelectorAll('input[name="mode"]').forEach((input) =>
      input.addEventListener('change', () => {
        state.mode = input.value;
        const button = main.querySelector('[data-action="create"]');
        button.innerHTML = `Continue with ${state.mode} ${icon('arrow')}`;
      }),
    );
    main
      .querySelector('#pdf-input')
      ?.addEventListener('change', (event) => acceptFile(event.target.files[0]));
    const dropzone = main.querySelector('#dropzone');
    dropzone?.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (!state.busy) dropzone.classList.add('dragging');
    });
    dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragging'));
    dropzone?.addEventListener('drop', (event) => {
      event.preventDefault();
      dropzone.classList.remove('dragging');
      if (event.dataTransfer.files.length > 1) {
        state.error = 'Please choose one PDF at a time.';
        render();
      } else acceptFile(event.dataTransfer.files[0]);
    });
    bindFindingButtons();
    main.querySelectorAll('[data-filter]').forEach((button) =>
      button.addEventListener('click', () => {
        state.filter = button.dataset.filter;
        render();
        main.querySelector(`[data-filter="${state.filter}"]`).focus();
      }),
    );
    main.querySelector('#finding-search')?.addEventListener('input', (event) => {
      state.query = event.target.value;
      main.querySelector('#findings-list').innerHTML = findingsMarkup();
      bindFindingButtons();
    });
    main.querySelector('#replacement')?.addEventListener('input', (event) => {
      const finding = state.findings.find((item) => item.id === state.selected);
      finding.draft = event.target.value;
      event.target.setCustomValidity('');
      updateUnsavedControls();
    });
    main.querySelector('#finding-form')?.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.busy) return;
      const finding = state.findings.find((item) => item.id === state.selected);
      if (!saveFindingValue(finding)) return;
      finding.status = finding.status === 'selected' ? 'unselected' : 'selected';
      state.confirmed = false;
      render();
      main.querySelector('#finding-form button[type="submit"]')?.focus();
      toast(
        finding.status === 'selected'
          ? 'Finding selected. Its saved value is applied in the interactive preview.'
          : 'Finding unselected. Its original value is shown in the interactive preview.',
      );
    });
    main.querySelector('#approve-check')?.addEventListener('change', (event) => {
      state.confirmed = event.target.checked;
      main.querySelector('[data-action="approve"]').disabled = !state.confirmed;
    });
  }

  function updateUnsavedControls() {
    const unsaved = hasUnsaved();
    for (const name of ['proceed', 'rescan', 'back-upload']) {
      const button = main.querySelector(`[data-action="${name}"]`);
      if (button) button.disabled = state.busy || unsaved;
    }
    const progress = main.querySelector('#review-progress');
    if (progress)
      progress.textContent = unsaved
        ? 'Save your edits before continuing.'
        : `${state.findings.filter((finding) => finding.status === 'selected').length} selected · ${state.findings.filter((finding) => finding.status === 'excluded').length} excluded · ${state.findings.filter((finding) => finding.status === 'unselected').length} unselected`;
  }

  function saveFindingValue(finding) {
    if (!finding) return false;
    const replacement = finding.draft.trim();
    if (!replacement) {
      const field = main.querySelector('#replacement');
      field.setCustomValidity('Enter a value before saving this finding.');
      field.reportValidity();
      return false;
    }
    finding.replacement = replacement;
    finding.draft = replacement;
    finding[state.mode === 'redaction' ? 'redactionValue' : 'anonymisationValue'] = replacement;
    return true;
  }

  function bindFindingButtons() {
    main.querySelectorAll('[data-finding]').forEach((button) => {
      if (button.dataset.bound) return;
      button.dataset.bound = 'true';
      button.addEventListener('click', () => {
        if (state.busy) return;
        const scroll = main.querySelector('#document-scroll');
        const scrollTop = scroll?.scrollTop || 0;
        const listTop = main.querySelector('#findings-list')?.scrollTop || 0;
        state.selected = button.dataset.finding;
        render();
        main.querySelector('#document-scroll').scrollTop = scrollTop;
        main.querySelector('#findings-list').scrollTop = listTop;
        // Explicit focus brings the editor into view when the panels stack on mobile.
        main.querySelector('#replacement')?.focus({ preventScroll: window.innerWidth > 700 });
      });
    });
  }

  async function action(name) {
    if (state.busy) return;
    if (name === 'exclude-finding') {
      const finding = state.findings.find((item) => item.id === state.selected);
      if (!saveFindingValue(finding)) return;
      finding.status = finding.status === 'excluded' ? 'unselected' : 'excluded';
      state.confirmed = false;
      render();
      main.querySelector('[data-action="exclude-finding"]')?.focus();
      toast(
        finding.status === 'excluded'
          ? 'Finding excluded. Its original value will be kept.'
          : 'Finding unselected. Its original value is shown in the interactive preview.',
      );
      return;
    }
    if (name === 'create' || name === 'sample') return createSession(name === 'sample');
    if (name === 'browse') return main.querySelector('#pdf-input').click();
    if (name === 'load-sample') {
      setFile(samplePdf(), true);
      render();
      main.querySelector('[data-action="analyse"]').focus();
      return;
    }
    if (name === 'remove-file') {
      releaseFile();
      state.error = '';
      render();
      main.querySelector('[data-action="browse"]').focus();
      return;
    }
    if (name === 'analyse' || name === 'rescan') return analyse(name === 'rescan');
    if (['back-upload', 'proceed'].includes(name) && hasUnsaved()) return;
    if (name === 'back-mode') {
      releaseFile();
      state.step = 0;
      state.sessionId = null;
      state.error = '';
      render(true);
      return;
    }
    if (name === 'back-upload') {
      state.step = 1;
      state.error = '';
      render(true);
      return;
    }
    if (name === 'back-review') {
      state.step = 2;
      state.confirmed = false;
      state.error = '';
      render(true);
      return;
    }
    if (name === 'proceed') {
      state.step = 3;
      state.confirmed = false;
      state.error = '';
      render(true);
      return;
    }
    if (name === 'zoom-in' || name === 'zoom-out') {
      state.zoom = Math.max(75, Math.min(150, state.zoom + (name === 'zoom-in' ? 25 : -25)));
      render();
      main.querySelector(`[data-action="${name}"]`)?.focus();
      return;
    }
    if (name === 'toggle-viewer') {
      state.nativeViewer = !state.nativeViewer;
      render();
      main.querySelector('[data-action="toggle-viewer"]').focus();
      return;
    }
    if (name === 'approve' && state.confirmed) {
      state.busy = true;
      state.error = '';
      render();
      try {
        const result = await mockApi.approve();
        if (disposed) return;
        state.receiptId = result.receiptId;
        state.approved = true;
        announce(
          state.sample
            ? 'Demo plan approved. You can download the updated sample PDF.'
            : 'Demo plan approved. The uploaded PDF remains unchanged.',
        );
      } catch (error) {
        if (disposed) return;
        state.error = error.message;
      }
      state.busy = false;
      render(true);
      return;
    }
    if (name === 'download-updated-pdf') return downloadUpdatedPdf();
    if (name === 'download') return downloadPlan();
    if (name === 'restart') {
      releaseFile();
      state.step = 0;
      state.sessionId = null;
      state.approved = false;
      state.receiptId = null;
      state.error = '';
      render(true);
    }
  }

  function downloadUpdatedPdf() {
    if (!state.sample) return;
    try {
      const file = latestSamplePdf();
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${state.file.name.replace(/\.pdf$/i, '')}.updated.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
      schedule(() => URL.revokeObjectURL(url), 1000);
      toast('Updated sample PDF downloaded. The source PDF is unchanged.');
    } catch (error) {
      state.error = error.message;
      render();
      main.querySelector('[data-action="download-updated-pdf"]')?.focus();
    }
  }

  function downloadPlan() {
    const plan = {
      prototype: true,
      warning:
        'Simulated findings and review decisions. The source PDF has not been sanitised or changed.',
      sessionId: state.sessionId,
      receiptId: state.receiptId,
      mode: state.mode,
      document: state.file.name,
      findingsSource: 'local fixture, not extracted from the document',
      exportScope: 'all-findings',
      findings: state.findings.map(
        ({ id, type, value, replacement, anonymisationValue, redactionValue, status, line }) => ({
          id,
          type,
          original: value,
          replacement,
          anonymisationValue: status !== 'unselected' ? anonymisationValue : null,
          redactionValue: status !== 'unselected' ? redactionValue : null,
          included: status === 'selected',
          reviewed: status !== 'unselected',
          status,
          sampleLocation: { page: 1, description: line },
        }),
      ),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `${state.file.name.replace(/\.pdf$/i, '')}.review-plan.json`;
    document.body.append(link);
    link.click();
    link.remove();
    schedule(() => URL.revokeObjectURL(url), 1000);
    toast('Demo review plan downloaded. The PDF is unchanged.');
  }

  // Generate the fictional sample PDF locally without a PDF library.
  function samplePdf() {
    return createSamplePdf(fixture);
  }

  function latestSamplePdf() {
    const reviewedFindings = new Map(state.findings.map((finding) => [finding.id, finding]));
    const outputFindings = fixture.map((original) => {
      const finding = reviewedFindings.get(original.id);
      return {
        ...original,
        value: finding?.status === 'selected' ? finding.replacement : original.value,
      };
    });
    return createSamplePdf(outputFindings);
  }

  function createSamplePdf(findings) {
    const winAnsiSpecial = new Map([
      ['€', 0x80],
      ['‚', 0x82],
      ['ƒ', 0x83],
      ['„', 0x84],
      ['…', 0x85],
      ['†', 0x86],
      ['‡', 0x87],
      ['ˆ', 0x88],
      ['‰', 0x89],
      ['Š', 0x8a],
      ['‹', 0x8b],
      ['Œ', 0x8c],
      ['Ž', 0x8e],
      ['‘', 0x91],
      ['’', 0x92],
      ['“', 0x93],
      ['”', 0x94],
      ['•', 0x95],
      ['–', 0x96],
      ['—', 0x97],
      ['˜', 0x98],
      ['™', 0x99],
      ['š', 0x9a],
      ['›', 0x9b],
      ['œ', 0x9c],
      ['ž', 0x9e],
      ['Ÿ', 0x9f],
    ]);
    const text = (value) => {
      let encoded = '';
      for (const character of String(value).replace(/[\r\n\t]/g, ' ')) {
        const codePoint = character.codePointAt(0);
        const byte =
          codePoint >= 0x20 && codePoint <= 0x7e
            ? codePoint
            : codePoint >= 0xa0 && codePoint <= 0xff
              ? codePoint
              : winAnsiSpecial.get(character);
        if (byte === undefined)
          throw new Error(
            'The updated sample PDF supports standard Western European characters. Replace unsupported characters and try again.',
          );
        encoded += String.fromCharCode(byte);
      }
      return `(${encoded.replace(/([\\()])/g, '\\$1')})`;
    };
    const wrap = (value, width = 82) => {
      const words = String(value)
        .replace(/[\r\n\t]/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
      const lines = [];
      let line = '';
      for (const word of words) {
        if (word.length > width) {
          if (line) lines.push(line);
          line = '';
          for (let index = 0; index < word.length; index += width)
            lines.push(word.slice(index, index + width));
        } else if (!line) line = word;
        else if (`${line} ${word}`.length <= width) line += ` ${word}`;
        else {
          lines.push(line);
          line = word;
        }
      }
      if (line) lines.push(line);
      return lines;
    };
    const findingLines = [];
    let findingY = 535;
    for (const finding of findings) {
      wrap(`${finding.type}:  ${finding.value}`).forEach((line, index) =>
        findingLines.push([50, findingY - index * 12, 10, line]),
      );
      findingY -= 29;
    }
    const lines = [
      [50, 785, 25, 'northbrook.'],
      [50, 766, 8, 'ADVISORY & PARTNERS - FICTIONAL SAMPLE'],
      [50, 710, 21, 'Client engagement letter'],
      [50, 690, 9, 'PRIVATE & CONFIDENTIAL - 06 NOVEMBER 2026'],
      [50, 650, 10, '01 / AN INTRODUCTION'],
      [
        50,
        625,
        10,
        'Thank you for choosing Northbrook Advisory. This letter outlines our proposed',
      ],
      [50, 607, 10, 'engagement and records the client information supplied for consultation.'],
      [50, 565, 10, '02 / CLIENT DETAILS'],
      ...findingLines,
      [50, 320, 10, '03 / SCOPE OF ENGAGEMENT'],
      [50, 295, 10, 'We will prepare an independent assessment and provide recommendations based'],
      [50, 277, 10, 'on the information made available to us. All materials are confidential.'],
      [50, 235, 10, 'Please review the details above before sharing outside the engagement team.'],
      [
        50,
        70,
        8,
        'NORTHBROOK ADVISORY - FICTIONAL SAMPLE DOCUMENT                                      01',
      ],
    ];
    const stream = lines
      .map(([x, y, size, value]) => `BT /F1 ${size} Tf ${x} ${y} Td (${text(value)}) Tj ET`)
      .join('\n');
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
      .slice(1)
      .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
      .join(
        '',
      )}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const bytes = Uint8Array.from(pdf, (character) => character.charCodeAt(0));
    return new File([bytes], 'Northbrook_Client_Engagement.pdf', { type: 'application/pdf' });
  }

  // Avoid navigation/drop defaults when a PDF is dropped outside the upload zone.
  const preventDrop = (event) => event.preventDefault();
  const handleBeforeUnload = () => {
    if (state.fileUrl) URL.revokeObjectURL(state.fileUrl);
  };
  window.addEventListener('dragover', preventDrop);
  window.addEventListener('drop', preventDrop);
  window.addEventListener('beforeunload', handleBeforeUnload);
  render();

  return () => {
    disposed = true;
    window.removeEventListener('dragover', preventDrop);
    window.removeEventListener('drop', preventDrop);
    window.removeEventListener('beforeunload', handleBeforeUnload);
    for (const [timer, callback] of timers) {
      clearTimeout(timer);
      callback();
    }
    timers.clear();
    releaseFile();
    main.replaceChildren();
    query('#steps').replaceChildren();
    query('#fail-request').checked = false;
    query('#empty-findings').checked = false;
    query('#toast').hidden = true;
  };
}

/**
 * سيف - المفكرة
 * A simple and elegant notes app
 */

// --- State Management ---
let notes = [];
let currentNoteId = null; // null means new note
let searchTerm = '';

// --- DOM Elements ---
const els = {
    app: document.getElementById('app'),
    mainView: document.getElementById('main-view'),
    editorView: document.getElementById('editor-view'),
    notesContainer: document.getElementById('notes-container'),
    emptyState: document.getElementById('empty-state'),
    noteCount: document.getElementById('note-count'),
    
    // Search
    searchToggle: document.getElementById('search-toggle'),
    searchContainer: document.getElementById('search-container'),
    searchInput: document.getElementById('search-input'),
    
    // Buttons
    addNoteBtn: document.getElementById('add-note-btn'),
    backBtn: document.getElementById('back-btn'),
    deleteBtn: document.getElementById('delete-btn'),
    saveBtn: document.getElementById('save-btn'),
    
    // Editor Inputs
    noteTitleInput: document.getElementById('note-title'),
    noteBodyInput: document.getElementById('note-body'),
    editorTitle: document.getElementById('editor-title'),
    lastSaved: document.getElementById('last-saved'),
    colorSwatches: document.querySelectorAll('.color-swatch')
};

// --- Initialization ---
function init() {
    loadNotes();
    renderNotes();
    setupEventListeners();
}

// --- Storage ---
function saveNotes() {
    localStorage.setItem('saif_notes', JSON.stringify(notes));
}

function loadNotes() {
    const stored = localStorage.getItem('saif_notes');
    notes = stored ? JSON.parse(stored) : [];
}

// --- Actions ---
function createNewNote() {
    currentNoteId = null;
    els.noteTitleInput.value = '';
    els.noteBodyInput.value = '';
    els.editorTitle.textContent = 'مذكرة جديدة';
    els.deleteBtn.style.display = 'none'; // Hide delete for new notes
    els.lastSaved.textContent = '';
    resetColorPicker();
    
    els.mainView.classList.remove('active');
    els.editorView.classList.add('active');
    
    // Focus title after small delay for transition
    setTimeout(() => {
        els.noteTitleInput.focus();
    }, 100);
}

function editNote(id) {
    const note = notes.find(n => n.id === id);
    if (!note) return;
    
    currentNoteId = id;
    els.noteTitleInput.value = note.title;
    els.noteBodyInput.value = note.body;
    els.editorTitle.textContent = 'تعديل المذكرة';
    els.deleteBtn.style.display = 'flex'; 
    els.lastSaved.textContent = `آخر حفظ: ${formatDate(note.updatedAt)}`;
    
    setSelectedColor(note.color || '#fff');
    
    els.mainView.classList.remove('active');
    els.editorView.classList.add('active');
}

function saveCurrentNote() {
    const title = els.noteTitleInput.value.trim();
    const body = els.noteBodyInput.value.trim();
    const color = getSelectedColor();
    
    // Validation
    if (!title && !body) {
        showAlert('من فضلك اكتب عنوانا أو محتوى للمذكرة');
        return;
    }

    const now = new Date().toISOString();
    
    if (currentNoteId) {
        // Update existing
        const index = notes.findIndex(n => n.id === currentNoteId);
        if (index > -1) {
            notes[index] = {
                ...notes[index],
                title: title || 'بدون عنوان',
                body: body,
                color: color,
                updatedAt: now
            };
        }
    } else {
        // Create new
        const newId = Date.now().toString();
        const newNote = {
            id: newId,
            title: title || 'بدون عنوان',
            body: body,
            color: color,
            createdAt: now,
            updatedAt: now
        };
        notes.unshift(newNote); // Add to top
        currentNoteId = newId;
        els.deleteBtn.style.display = 'flex'; // Show delete after save
    }
    
    saveNotes();
    showSuccess('تم الحفظ بنجاح');
    closeEditor();
}

function deleteCurrentNote() {
    if (!currentNoteId) return;
    
    if (confirm('هل أنت متأكد من حذف هذه المذكرة؟')) {
        notes = notes.filter(n => n.id !== currentNoteId);
        saveNotes();
        closeEditor();
        showSuccess('تم حذف المذكرة');
    }
}

function closeEditor() {
    els.editorView.classList.remove('active');
    els.mainView.classList.add('active');
    renderNotes();
    currentNoteId = null;
}

// --- Rendering ---
function renderNotes() {
    // Filter notes based on search
    const filteredNotes = notes.filter(note => {
        const term = searchTerm.toLowerCase();
        return note.title.toLowerCase().includes(term) || note.body.toLowerCase().includes(term);
    }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    // Update count
    els.noteCount.textContent = filteredNotes.length;

    // Handle Empty State
    if (filteredNotes.length === 0) {
        els.emptyState.style.display = 'flex';
        els.notesContainer.querySelectorAll('.note-card').forEach(el => el.remove());
        
        if (searchTerm) {
            els.emptyState.querySelector('h2').textContent = 'لا توجد نتائج';
            els.emptyState.querySelector('p').textContent = `لا توجد مذكرات تطابق "${searchTerm}"`;
        } else {
            els.emptyState.querySelector('h2').textContent = 'لا توجد مذكرات بعد';
            els.emptyState.querySelector('p').textContent = 'اضغط على الزر الساخن لإضافة أولى مذكراتك';
        }
    } else {
        els.emptyState.style.display = 'none';
        
        // Clear existing cards
        els.notesContainer.querySelectorAll('.note-card').forEach(el => el.remove());
        
        // Create new cards
        filteredNotes.forEach((note, index) => {
            const card = document.createElement('div');
            card.className = 'note-card';
            card.dataset.color = note.color || '#fff';
            card.style.animationDelay = `${index * 50}ms`;
            
            card.innerHTML = `
                <div class="note-title">${escapeHtml(note.title)}</div>
                <div class="note-body">${escapeHtml(note.body)}</div>
                <div class="note-meta">
                    <span>${formatDate(note.updatedAt)}</span>
                    <span></span>
                </div>
            `;
            
            card.addEventListener('click', () => editNote(note.id));
            els.notesContainer.appendChild(card);
        });
    }
}

// --- Utilities ---
function formatDate(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    
    // Check if same day
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    }
    
    // Last 7 days
    const diffTime = now - date;
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 7) {
        try {
            // simple approximation for relative time in Arabic
            // For simplicity, we use locale string date
            return date.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
        } catch(e) {
            return date.toLocaleString();
        }
    }
    
    return date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
}

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// --- Color Picker Logic ---
function resetColorPicker() {
    els.colorSwatches.forEach(sw => sw.classList.remove('selected'));
    // Default to white/first
    if(els.colorSwatches[0]) els.colorSwatches[0].classList.add('selected');
}

function getSelectedColor() {
    const selected = els.colorSwatches.find(sw => sw.classList.contains('selected'));
    return selected ? selected.dataset.color : '#fff';
}

function setSelectedColor(color) {
    els.colorSwatches.forEach(sw => {
        if (sw.dataset.color === color) {
            sw.classList.add('selected');
        } else {
            sw.classList.remove('selected');
        }
    });
}

// --- UI Feedback ---
function showAlert(message) {
    // Simple alert for now to keep dependencies low
    alert(message);
}

function showSuccess(message) {
    els.lastSaved.textContent = message;
    setTimeout(() => {
        if (els.lastSaved.textContent === message) {
             els.lastSaved.textContent = `آخر حفظ: ${formatDate(new Date().toISOString())}`;
        }
    }, 2000);
}

// --- Event Listeners ---
function setupEventListeners() {
    // Add New Note
    els.addNoteBtn.addEventListener('click', createNewNote);
    
    // Back Button
    els.backBtn.addEventListener('click', () => {
        if (els.noteTitleInput.value || els.noteBodyInput.value) {
             if(confirm('سيتم فقدان التغييرات غير المحفوظة. هل تريد المتابعة؟')) {
                 closeEditor();
             }
        } else {
            closeEditor();
        }
    });
    
    // Delete Button
    els.deleteBtn.addEventListener('click', deleteCurrentNote);
    
    // Save Button
    els.saveBtn.addEventListener('click', saveCurrentNote);
    
    // Search Toggle
    els.searchToggle.addEventListener('click', () => {
        els.searchContainer.classList.toggle('hidden');
        if (!els.searchContainer.classList.contains('hidden')) {
            els.searchInput.focus();
        } else {
            els.searchInput.value = '';
            searchTerm = '';
            renderNotes();
        }
    });
    
    // Search Input
    els.searchInput.addEventListener('input', (e) => {
        searchTerm = e.target.value;
        renderNotes();
    });
    
    // Color Swatches
    els.colorSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            els.colorSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
        });
    });
    
    // Keyboard shortcut: Ctrl/Cmd + S to save
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            if (els.editorView.classList.contains('active')) {
                e.preventDefault();
                saveCurrentNote();
            }
        }
    });
}

// Start the app
init();
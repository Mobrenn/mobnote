let token = null;

// Smooth Scroll
if (document.querySelector('a[href^="#"]')) {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            window.scrollTo({
                top: target.offsetTop - 70,
                behavior: 'smooth'
            });
        });
    });
}

// Hamburger Menü
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');

if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });
}

// Kayıt Olma
document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault(); // Sayfanın yenilenmesini engelle
    const email = document.getElementById('reg-email')?.value;
    const password = document.getElementById('reg-password')?.value;
    if (!email || !password) {
        alert('E-posta ve şifre gerekli.');
        return;
    }
    try {
        const response = await fetch('https://alden-shiftless-catarina.ngrok-free.dev/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        alert(data.message || data.error);
    } catch (err) {
        console.error('Kayıt hatası:', err);
        alert('Sunucuyla bağlantı hatası.');
    }
});

// Giriş Yapma
document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault(); // Sayfanın yenilenmesini engelle
    const email = document.getElementById('login-email')?.value;
    const password = document.getElementById('login-password')?.value;
    if (!email || !password) {
        alert('E-posta ve şifre gerekli.');
        return;
    }
    try {
        const response = await fetch('https://alden-shiftless-catarina.ngrok-free.dev/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (data.token) {
            token = data.token;
            localStorage.setItem('token', token); // Token'ı sakla
            window.location.href = 'notes.html'; // Yeni sayfaya yönlendir
        } else {
            alert(data.error);
        }
    } catch (err) {
        console.error('Giriş hatası:', err);
        alert('Sunucuyla bağlantı hatası.');
    }
});

// Not Ekleme
async function addNote() {
    const content = document.getElementById('note-content')?.value;
    if (!content) {
        alert('Not içeriği gerekli.');
        return;
    }
    try {
        const response = await fetch('https://alden-shiftless-catarina.ngrok-free.dev/notes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ content })
        });
        const data = await response.json();
        alert(data.message || data.error);
        document.getElementById('note-content').value = '';
        loadNotes();
    } catch (err) {
        console.error('Not ekleme hatası:', err);
        alert('Sunucuyla bağlantı hatası.');
    }
}

// Notları Yükleme
async function loadNotes() {
    token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    try {
        const response = await fetch('https://alden-shiftless-catarina.ngrok-free.dev/notes', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const notes = await response.json();
        const noteList = document.getElementById('note-list');
        if (noteList) {
            noteList.innerHTML = '';
            notes.forEach((note, index) => {
                const li = document.createElement('li');
                li.style.animationDelay = `${index * 0.1}s`;

                const noteContent = document.createElement('div');
                noteContent.className = 'note-content';
                const noteText = document.createElement('textarea');
                noteText.value = note.content;
                noteText.disabled = true;
                noteContent.appendChild(noteText);

                li.appendChild(noteContent);

                const editBtn = document.createElement('button');
                editBtn.textContent = 'Düzenle';
                editBtn.onclick = () => toggleEdit(note.id, noteText, editBtn, saveBtn);
                li.appendChild(editBtn);

                const saveBtn = document.createElement('button');
                saveBtn.textContent = 'Kaydet';
                saveBtn.style.display = 'none';
                saveBtn.onclick = () => saveNote(note.id, noteText, editBtn, saveBtn);
                li.appendChild(saveBtn);

                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = 'Sil';
                deleteBtn.onclick = () => deleteNote(note.id);
                li.appendChild(deleteBtn);

                noteList.appendChild(li);
            });
        }
    } catch (err) {
        console.error('Not listeleme hatası:', err);
        alert('Notlar yüklenemedi.');
    }
}

// Not Düzenleme
function toggleEdit(id, noteText, editBtn, saveBtn) {
    noteText.disabled = false;
    noteText.focus();
    editBtn.style.display = 'none';
    saveBtn.style.display = 'inline';
}

// Not Kaydetme
async function saveNote(id, noteText, editBtn, saveBtn) {
    const content = noteText.value;
    try {
        const response = await fetch(`https://alden-shiftless-catarina.ngrok-free.dev/notes/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ content })
        });
        const data = await response.json();
        alert(data.message || data.error);
        noteText.disabled = true;
        editBtn.style.display = 'inline';
        saveBtn.style.display = 'none';
    } catch (err) {
        console.error('Not düzenleme hatası:', err);
        alert('Sunucuyla bağlantı hatası.');
    }
}

// Not Silme
async function deleteNote(id) {
    try {
        const response = await fetch(`https://alden-shiftless-catarina.ngrok-free.dev/notes/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        alert(data.message || data.error);
        loadNotes();
    } catch (err) {
        console.error('Not silme hatası:', err);
        alert('Sunucuyla bağlantı hatası.');
    }
}

// Çıkış Yapma
function logout() {
    token = null;
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}

// İletişim Formu Gönderme
document.getElementById('iletisimFormu')?.addEventListener('submit', function(e) {
    e.preventDefault(); // Sayfanın yenilenmesini engelle
    const form = this;
    fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: new FormData(form)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Mesajınız başarıyla gönderildi!');
            form.reset();
        } else {
            alert('Mesaj gönderilirken bir hata oluştu. Lütfen tekrar deneyin.');
        }
    })
    .catch(() => {
        alert('Bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
    });
});

// Notlar Sayfasında Notları Yükle
if (window.location.pathname.includes('notes.html')) {
    window.addEventListener('load', loadNotes);
}
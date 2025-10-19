const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');
const cors = require('cors');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'Swtmoon12.', // BURAYA MYSQL ROOT ŞİFRENİZİ GİRİN
    database: 'note_app'
});

db.connect(err => {
    if (err) {
        console.error('MySQL bağlantı hatası:', err);
        return;
    }
    console.log('MySQL bağlandı!');
});

const JWT_SECRET = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0'; // Güvenli, rastgele üretilmiş anahtar

// E-posta transporter'ı (Gmail için)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'mobrenservices@gmail.com', // BURAYA KENDİ GMAIL ADRESİNİZİ GİRİN
        pass: 'lqfi hbfy zlrb yrjw' // BURAYA GMAIL UYGULAMA PAROLANIZI GİRİN
    }
});

// Kayıt endpoint'i
app.post('/register', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'E-posta ve şifre gerekli.' });
    }
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const verificationToken = crypto.randomBytes(32).toString('hex');
        db.query('INSERT INTO users (email, password, verification_token) VALUES (?, ?, ?)', 
            [email, hashedPassword, verificationToken], 
            (err, result) => {
                if (err) {
                    console.error('Kayıt hatası:', err);
                    if (err.code === 'ER_DUP_ENTRY') {
                        return res.status(400).json({ error: 'Bu e-posta adresi zaten kayıtlı.' });
                    }
                    return res.status(400).json({ error: 'Kayıt sırasında bir hata oluştu.' });
                }
                const mailOptions = {
                    from: 'mobrenservices@gmail.com',
                    to: email,
                    subject: 'Not Uygulaması Doğrulama',
                    text: `Hesabınızı doğrulamak için bu linke tıklayın: https://alden-shiftless-catarina.ngrok-free.dev/verify/${verificationToken}`
                };
                transporter.sendMail(mailOptions, (error, info) => {
                    if (error) {
                        console.error('E-posta gönderme hatası:', error);
                        return res.status(500).json({ error: 'Doğrulama e-postası gönderilemedi.' });
                    }
                    res.status(201).json({ message: 'Kayıt başarılı! Doğrulama e-postası gönderildi.' });
                });
            }
        );
    } catch (err) {
        console.error('Şifre hashleme hatası:', err);
        res.status(500).json({ error: 'Sunucu hatası.' });
    }
});

// Doğrulama endpoint'i
app.get('/verify/:token', (req, res) => {
    const { token } = req.params;
    db.query('SELECT * FROM users WHERE verification_token = ?', [token], (err, results) => {
        if (err) {
            console.error('Doğrulama sorgusu hatası:', err);
            return res.status(500).json({ error: 'Sunucu hatası.' });
        }
        if (results.length === 0) {
            console.error('Doğrulama hatası: Geçersiz token:', token);
            return res.status(400).json({ error: 'Geçersiz veya süresi dolmuş doğrulama tokenı.' });
        }
        db.query(
            'UPDATE users SET verified = TRUE, verification_token = NULL WHERE verification_token = ?',
            [token],
            (updateErr, updateResult) => {
                if (updateErr) {
                    console.error('Doğrulama güncelleme hatası:', updateErr);
                    return res.status(500).json({ error: 'Hesap doğrulama sırasında hata oluştu.' });
                }
                res.json({ message: 'Hesabınız doğrulandı! Şimdi giriş yapabilirsiniz.' });
            }
        );
    });
});

// Giriş endpoint'i
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'E-posta ve şifre gerekli.' });
    }
    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
        if (err || results.length === 0) {
            console.error('Giriş hatası:', err);
            return res.status(401).json({ error: 'Kullanıcı bulunamadı.' });
        }
        const user = results[0];
        if (!user.verified) {
            return res.status(401).json({ error: 'Hesabınız doğrulanmadı. E-postanızı kontrol edin.' });
        }
        try {
            const isValid = await bcrypt.compare(password, user.password);
            if (!isValid) {
                return res.status(401).json({ error: 'Hatalı şifre.' });
            }
            const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1h' });
            res.json({ token, message: 'Giriş başarılı.' });
        } catch (err) {
            console.error('Giriş hatası:', err);
            res.status(500).json({ error: 'Sunucu hatası.' });
        }
    });
});

// Middleware: Token doğrulama
const authenticate = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token gerekli.' });
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            console.error('Token doğrulama hatası:', err);
            return res.status(401).json({ error: 'Geçersiz token.' });
        }
        req.userId = decoded.userId;
        next();
    });
};

// Not ekleme
app.post('/notes', authenticate, (req, res) => {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Not içeriği gerekli.' });
    db.query('INSERT INTO notes (user_id, content) VALUES (?, ?)', [req.userId, content], (err, result) => {
        if (err) {
            console.error('Not ekleme hatası:', err);
            return res.status(500).json({ error: 'Not eklenemedi.' });
        }
        res.status(201).json({ message: 'Not eklendi.', id: result.insertId });
    });
});

// Notları listeleme
app.get('/notes', authenticate, (req, res) => {
    db.query('SELECT * FROM notes WHERE user_id = ? ORDER BY id DESC', [req.userId], (err, results) => {
        if (err) {
            console.error('Not listeleme hatası:', err);
            return res.status(500).json({ error: 'Notlar alınamadı.' });
        }
        res.json(results);
    });
});

// Not düzenleme
app.put('/notes/:id', authenticate, (req, res) => {
    const noteId = req.params.id;
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Not içeriği gerekli.' });
    db.query('UPDATE notes SET content = ? WHERE id = ? AND user_id = ?', [content, noteId, req.userId], (err, result) => {
        if (err || result.affectedRows === 0) {
            console.error('Not düzenleme hatası:', err);
            return res.status(404).json({ error: 'Not bulunamadı.' });
        }
        res.json({ message: 'Not güncellendi.' });
    });
});

// Not silme
app.delete('/notes/:id', authenticate, (req, res) => {
    const noteId = req.params.id;
    db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [noteId, req.userId], (err, result) => {
        if (err || result.affectedRows === 0) {
            console.error('Not silme hatası:', err);
            return res.status(404).json({ error: 'Not bulunamadı.' });
        }
        res.json({ message: 'Not silindi.' });
    });
});

app.listen(5000, '0.0.0.0', () => console.log('Sunucu 5000 portunda çalışıyor'));
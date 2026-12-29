# 1. Mulai dari image resmi yang sudah berisi Node.js 26
FROM node:26-alpine

# 2. Semua perintah berikutnya jalan di folder /app
WORKDIR /app

# 3. Copy daftar package dulu, supaya hasil install bisa di-cache
COPY package*.json ./

# 4. Install package yang dipakai di production saja
RUN npm ci --omit=dev

# 5. Baru copy kode aplikasinya
COPY . .

# 6. Jalankan sebagai user biasa, bukan root
ENV NODE_ENV=production
USER node

# 7. Catatan: aplikasi mendengarkan di port 3000
EXPOSE 3000

# 8. Perintah yang jalan saat container dinyalakan
CMD ["node", "app.js"]

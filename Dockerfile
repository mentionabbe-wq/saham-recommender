FROM node:20-alpine

WORKDIR /app

# Install dependency dulu (memanfaatkan cache layer)
COPY package.json package-lock.json* ./
RUN npm install --omit=dev

# Salin sisa kode
COPY . .

# Data persisten (settings & hasil scan) disimpan di sini
ENV DATA_DIR=/app/data
ENV PORT=3000
RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "server.js"]

# PRESIDENT SCHOOL MATHEMATICS — tashqi npm paketlarisiz (faqat Node.js standart kutubxonasi)
FROM node:24-alpine

ENV NODE_ENV=production \
    DATA_DIR=/data \
    PORT=8080

WORKDIR /app
COPY package.json start.js ./
COPY server ./server
COPY database ./database
COPY miniapp ./miniapp

# Ma'lumotlar (SQLite + zaxiralar) shu papkada — Railway Volume yoki docker volume ulanadi.
# Railway Volume root egaligida ulanadi, shuning uchun jarayon standart foydalanuvchida ishlaydi.
RUN mkdir -p /data
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:${PORT}/healthz || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "start.js"]

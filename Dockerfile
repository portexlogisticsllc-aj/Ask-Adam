FROM node:22-alpine AS frontend-build
WORKDIR /app/mobile
COPY mobile/package*.json ./
RUN npm ci --no-audit --no-fund
COPY mobile/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
ENV ASKADAM_HOST=0.0.0.0
ENV ASKADAM_PORT=8787
COPY backend/ ./backend/
COPY --from=frontend-build /app/mobile/dist ./mobile/dist
EXPOSE 8787
CMD ["python", "/app/backend/server.py"]

FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
RUN npx tsc 2>/dev/null || true
EXPOSE 3000
CMD ["npx", "tsx", "src/cli/index.ts", "serve"]
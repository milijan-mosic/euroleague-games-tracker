FROM node:24-alpine

WORKDIR /app
RUN chown node:node /app
USER node
ENV NODE_ENV=production

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --chown=node:node . .

EXPOSE 3000
CMD ["node", "server.js"]

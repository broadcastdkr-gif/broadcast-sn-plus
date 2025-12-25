FROM node:18-alpine

WORKDIR /app

# Install FFmpeg
RUN apk add --no-cache ffmpeg

# Copy package files
COPY package*.json ./
RUN npm install

# Copy source and build
COPY . .
RUN npm run build

# Remove dev dependencies after build
RUN npm prune --production

# Create necessary directories
RUN mkdir -p /data/hls /data/logs /data/db

EXPOSE 3001

CMD ["npm", "start"]


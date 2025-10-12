FROM node:20-alpine

WORKDIR /app

# Copy package files and install deps
COPY package*.json ./
RUN npm ci --only=production

# Copy the server directory from src/server to /app/server
COPY src/server/ server/

# Copy src (for frontend if needed later, though build step may be needed)
COPY src/ src/

# Install dev dependencies if needed for build (e.g., for React)
RUN npm install

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000', (res) => { if (res.statusCode !== 200) throw new Error('Failed') })"

# Start the server with the correct path
CMD ["node", "server/server.js"]
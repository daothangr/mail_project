FROM node:18-alpine

# Cài các gói cần thiết để chạy docker CLI
RUN apk add --no-cache \
    docker-cli \
    bash \
    curl \
    ca-certificates \
    git \
    openssh

WORKDIR /app

# Copy package.json và package-lock.json
COPY package*.json ./

# Cài dependencies
RUN npm install

# Copy toàn bộ source code
COPY . .

# Thư mục lưu file postfix-accounts.cf
VOLUME ["/data"]

# Mở cổng API
EXPOSE 3001

# Chạy API bằng npm start
CMD ["npm", "start"]

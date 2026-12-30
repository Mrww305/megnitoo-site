# Dockerfile
FROM nginx:alpine

COPY *.html /usr/share/nginx/html/
COPY style.css /usr/share/nginx/html/style.css
COPY script.js /usr/share/nginx/html/script.js

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

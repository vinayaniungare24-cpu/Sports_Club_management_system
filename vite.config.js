import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const page = (name) => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        home: page('./index.html'),
        membership: page('./membership.html'),
        login: page('./login.html'),
        adminDashboard: page('./admin-dashboard.html'),
        signup: page('./signup.html'),
        about: page('./about.html'),
        events: page('./events.html'),
        contact: page('./contact.html'),
        notFound: page('./404.html'),
      },
    },
  },
});

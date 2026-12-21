import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  plugins:[
    react(),
    VitePWA({
      registerType:'autoUpdate',
      includeAssets:['school-icon.svg'],
      manifest:{
        name:'Nyakiambi Secondary School Management System',
        short_name:'Nyakiambi School',
        description:'School management system for Nyakiambi Secondary School',
        theme_color:'#102f26',
        background_color:'#102f26',
        display:'standalone',
        orientation:'any',
        start_url:'/',
        scope:'/',
        icons:[
          {
            src:'/school-icon.svg',
            sizes:'any',
            type:'image/svg+xml',
            purpose:'any'
          }
        ]
      }
    })
  ]
});

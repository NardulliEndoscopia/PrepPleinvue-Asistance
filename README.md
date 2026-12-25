# 🏥 Asistente de Preparación para Colonoscopia — Dr. Nardulli

App React/Vite con soporte multilingüe (14 idiomas) y narración de audio por IA (Gemini TTS).

## 🚀 Deploy en Vercel (5 minutos, gratis)

### Opción A — Drag & Drop (más rápido)
1. Ve a [vercel.com](https://vercel.com) y crea cuenta con GitHub
2. Haz `npm install` local primero
3. Arrastra esta carpeta entera a Vercel
4. No añadas claves de Gemini a la compilación del navegador. La narración por IA requiere una integración de servidor segura.
5. ¡Deploy!

### Opción B — Via GitHub
```bash
# 1. Instalar dependencias
npm install

# 2. Crear repo en GitHub y subir
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/TU_USUARIO/colonoscopia-app.git
git push -u origin main
```
3. En [vercel.com](https://vercel.com) → New Project → importar repo
4. No publiques claves API ni las incluyas en variables incorporadas al JavaScript del navegador. Si se habilita Gemini, conserva la clave únicamente en el servidor.
5. Deploy ✅

## 💻 Desarrollo local

```bash
npm install
npm run dev
# → http://localhost:3000
```

## 🌍 Idiomas soportados
Español, English, Français, Deutsch, Italiano, Português, Русский, Українська, 中文, Svenska, العربية, Norsk, Nederlands, Suomi

## ✨ Características
- 11 pantallas paso a paso de preparación
- Narración de audio por IA (Gemini TTS)  
- Soporte RTL para árabe
- Diseño responsive (móvil + escritorio)
- Barra de progreso visual
- Selector de idioma integrado

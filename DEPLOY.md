# 🚀 Deploy Guide — Colonoscopia App

## Opción 1: Vercel (recomendado, gratis)

### Paso 1: Subir a GitHub
```bash
git init
git add .
git commit -m "Colonoscopia app - Dr. Nardulli"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/colonoscopia-nardulli.git
git push -u origin main
```

### Paso 2: Importar en Vercel
1. Ve a https://vercel.com → Sign Up con GitHub
2. "Add New Project" → selecciona el repo
3. En "Environment Variables" añade:
   - Name: `GEMINI_API_KEY`
   - Value: `AIzaSyD5fWL3vdeA0V-Xkgt-UCyvBhRxy5KhuIk`
4. Click "Deploy"

✅ URL pública lista en ~2 min

## Opción 2: Netlify (gratis)

1. Ve a https://netlify.com → conecta GitHub
2. Importa el repo, settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
3. Site settings → Environment Variables → añade `GEMINI_API_KEY`

## Configuración local
```bash
npm install
# Crea .env.local con:
# GEMINI_API_KEY=AIzaSyD5fWL3vdeA0V-Xkgt-UCyvBhRxy5KhuIk
npm run dev
```

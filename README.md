# ⚽ KF Malisheva Academy

Platformë e plotë për menaxhimin e akademisë së futbollit — backend **.NET 10 (Clean Architecture)** dhe frontend **React + Vite**, me dizajn 2026, animacione futbolli dhe ngjyrat e klubit **KF Malisheva** (blu mbretërore + e bardhë + ari).

## Arkitektura

```
Football_Academy/
├── backend/                          # .NET 10 — Clean Architecture
│   ├── FootballAcademy.Domain/       # Entitete, enums (pa varësi)
│   ├── FootballAcademy.Application/  # DTO, interfaca, shërbime (logjika)
│   ├── FootballAcademy.Infrastructure/ # EF Core, Identity, JWT, shërbime
│   └── FootballAcademy.API/          # Controllers, auth, Swagger
└── frontend/                         # React + Vite + Framer Motion + Recharts
```

**Rrjedha e varësive:** API → Infrastructure → Application → Domain.

## Funksionalitetet (18 fusha)

1. Menaxhim lojtarësh (profile, foto, histori, transferim) · 2. Aplikim online + aprovim · 3. Stërvitje + konfirmim pjesëmarrjeje · 4. Sistemi i pjesëmarrjes + raporte · 5. Ndeshje + formacione · 6. Statistika lojtarësh · 7. Vlerësime nga trajnerët (me grafikë) · 8. Njoftime · 9. Kalendar i unifikuar · 10. Chat · 11. Portali i prindit · 12. Distinktivë / motivim · 13. Galeri multimedia · 14. Pagesa · 15. Admin dashboard · 16. Role (Admin/Trajner/Prind) · 17. Raporte · 18. Funksione të avancuara.

## Si të nisësh

### Parakushtet
- .NET 10 SDK · Node 20+ · SQL Server (Express mjafton)

### Backend
```powershell
cd backend
dotnet ef database update --project FootballAcademy.Infrastructure --startup-project FootballAcademy.API
cd FootballAcademy.API
dotnet run --urls http://localhost:5080
```
API: `http://localhost:5080` · Swagger: `http://localhost:5080/swagger`

> Connection string është në `appsettings.json` (parazgjedhje: `localhost\SQLEXPRESS`). Migrimi krijon DB-në dhe mbjell të dhënat fillestare.

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
App: `http://localhost:5173` (proxy `/api` → `:5080`)

## Llogaria fillestare (admin)
- **Email:** `admin@kfmalisheva.com`
- **Fjalëkalimi:** `Admin#2026`

Trajnerët dhe prindërit krijohen nga admini (ose prindërit përmes aprovimit të aplikimit).

## Rolet & aksesi
- **Guest** — faqja hyrëse + formë aplikimi.
- **Admin** — akses i plotë: lojtarë, grupmosha, pagesa, përdorues, njoftime.
- **Trajner** — lojtarë, stërvitje, pjesëmarrje, ndeshje, vlerësime, shpërblime.
- **Prind** — profilet e fëmijëve, progresi, konfirmim stërvitjesh, chat, galeri.

## Stack teknik
**Backend:** ASP.NET Core 10, EF Core 10 (SQL Server), ASP.NET Identity, JWT Bearer, Swagger.
**Frontend:** React 19, Vite, React Router, Axios, Framer Motion (animacione), Recharts (grafikë), Font Awesome.

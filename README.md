# RecipeHub



Social recipe app — pick ingredients, find recipes you can make, track cost & macros, share with the community.



**Stack:** Next.js + Typescript · Node.js + Express · PostgreSQL + Prisma · USDA + Gemini + Spoonacular APIs

**Auth:** Passport.js (Local+ Google OAuth2.0)

Spoonacular recipes can be viewed in-app and **saved to RecipeHub** (likes, comments, feed).



## Run locally



You need two terminals.



**Backend** (`backend/`):



```bash

npm install

cp .env.example .env   # fill in your values

npx prisma migrate deploy

npx prisma generate

npm run dev

```



Runs at http://localhost:8080



**Frontend** (`frontend/`):



```bash

npm install

npm run dev

```



Runs at http://localhost:3000



## Environment variables



Copy `backend/.env.example` → `backend/.env` and set:



| Variable | Required |

|----------|----------|

| `DATABASE_URL` | Yes |

| `JWT_SECRET` | Yes |

| `SPOONACULAR_API_KEY` | Yes (recipe matching) |

| `USDA_API_KEY` | Yes (ingredient nutrition) |

| `GEMINI_API_KEY` | No (AI cost & macro estimates) |

| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No (Google login only) |



Get API keys: [Spoonacular](https://spoonacular.com/food-api) · [USDA](https://fdc.nal.usda.gov/api-key-signup) · [Gemini free](https://aistudio.google.com/apikey)



## Useful commands



```bash

# View/edit users in the database (e.g. set role to "admin")

cd backend && npx prisma studio

```



## Team



CS110 Final Project — Aaron, DJ & Brandon

## Division of Roles

Aaron - Recipe feed and recipe creation functionality
DJ - Database architecture and user authentication (Google OAuth and standard email/password sign-in)
Brandon - Ingredient-based recipe search, third-party API integration, and admin dashboard

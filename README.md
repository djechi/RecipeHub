[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/c4wSHrp5)

[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=23788963&assignment_repo_type=AssignmentRepo)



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

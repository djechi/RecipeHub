[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/c4wSHrp5)
[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=23788963&assignment_repo_type=AssignmentRepo)

## Tech Stack
- Front End: React + Next.js + Typescript + TailwindCSS
- Back End: Node.js + Express 
- Database: PostgreSQL + Prisma

## Steps to run code
### Backend:
- cd backend
- npm install
- Create a .env file in the backend folder
- npx prisma generate
- npm run dev

### Frontend:
- cd frontend
- npm install
- npm run dev

### .env file format:
```
DATABASE_URL= 
JWT_SECRET=  
PORT=8080  
```

## Project description
### RecipeHub
- RecipeHub is a social media web application tailored around user-generated recipes. Users can post their own recipes, share, and discover recipes from other users. Additionally, users can scroll through the homepage feed to find recipes to like/dislike or comment on to interact with the community. Unlike typical recipe posting websites, RecipeHub revolves around community interaction. Users don’t want to just look at instructions; they also want to discover what others are making and share their feedback. 
- Users register for an account and create a profile
- Users can post recipes with the following information
  - Title of the recipe
  - Description of the food
  - Ingredients
  - Cooking Instructions
  - Optional images
  - Category or tags like breakfast/lunch/dinner, high-protein, etc.
- Users can scroll on the homepage feed to discover recipes
- Users can like, dislike, and comment on recipes
- Users can view recipe details and save recipes

### Working Sections/Current Progress
- Backend: 
  - Routing/framework for authentication, recipe page, and like/dislike/save for recipes
- Frontend: 
  - Login/Register page: Users can log in/register an account to access or create a profile 
  - Feed page: Basic layout for feed page, includes logout feature

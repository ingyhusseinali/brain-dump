// A built-in recipe book: Egyptian home cooking plus quick weeknight meals.
// Written in the same Markdown shape Claude uses, so they show as ingredient tiles and step cards.

export type RecipeTag = "egyptian" | "quick" | "healthy" | "sweet";

export interface BookRecipe {
  slug: string;
  title: string;
  tags: RecipeTag[];
  content: string;
}

const r = (slug: string, title: string, tags: RecipeTag[], meta: string, ingredients: string[], steps: string[], tip?: string): BookRecipe => ({
  slug,
  title,
  tags,
  content:
    `${meta}\n\n## Ingredients\n${ingredients.map((i) => `- [ ] ${i}`).join("\n")}\n\n## Steps\n${steps.map((s, n) => `${n + 1}. ${s}`).join("\n")}` +
    (tip ? `\n\n## Tip\n${tip}` : ""),
});

export const RECIPE_BOOK: BookRecipe[] = [
  r("koshari", "Koshari · كشري", ["egyptian"], "⏱ 1 h · 🍽 4 servings · Medium",
    ["1 cup brown lentils", "1 cup rice", "250 g macaroni", "1 can chickpeas, drained", "3 onions, thinly sliced", "400 g tomato sauce", "4 cloves garlic, crushed", "3 tbsp vinegar", "1 tsp cumin", "Oil, salt, chili flakes"],
    ["Boil the lentils for 20 minutes until just soft, then drain.", "Fry the onions in plenty of oil until deep brown and crispy, about 15 minutes. Lift out and keep the oil.", "Cook the rice and lentils together in 2 tbsp of the onion oil with 2 cups water for 20 minutes.", "Boil the macaroni in salted water until tender.", "For the sauce: fry half the garlic, add tomato sauce, cumin and salt, simmer 10 minutes.", "For the da'ah: mix the rest of the garlic with vinegar, a little water and chili.", "Layer rice and lentils, macaroni, chickpeas, sauce, da'ah and crispy onions on top."],
    "Make a double batch of crispy onions and keep them in a jar for the week."),
  r("molokhia", "Molokhia with chicken · ملوخية بالفراخ", ["egyptian"], "⏱ 1 h 15 min · 🍽 4 servings · Medium",
    ["1 whole chicken, cut in pieces", "400 g frozen minced molokhia", "8 cloves garlic, crushed", "1 tbsp ground coriander", "2 tbsp ghee", "1 onion, 3 cardamom pods, 2 bay leaves", "Salt and pepper"],
    ["Boil the chicken with onion, cardamom and bay leaves for 45 minutes. Keep the broth.", "Bring 1 litre of broth to a simmer and stir in the frozen molokhia. Don't let it boil hard.", "Fry the garlic and coriander in ghee until golden (the ta'leya) and pour it straight in.", "Roast or pan-fry the chicken pieces until browned.", "Serve with white rice or bread."],
    "The famous gasp while pouring the ta'leya is optional but traditional."),
  r("ful", "Ful medames · فول مدمس", ["egyptian", "quick", "healthy"], "⏱ 10 min · 🍽 2 servings · Easy",
    ["1 can fava beans (ful)", "2 tbsp olive oil", "1 lemon, juiced", "1 tsp cumin", "1 tomato, diced", "1 clove garlic, crushed", "Salt, chili, parsley", "Baladi bread"],
    ["Warm the beans with a splash of their liquid for 5 minutes.", "Mash about half of them with a fork.", "Stir in garlic, cumin, lemon and salt.", "Top with olive oil, tomato, parsley and chili. Eat with warm bread."]),
  r("shakshuka", "Egyptian shakshuka · شكشوكة", ["egyptian", "quick"], "⏱ 15 min · 🍽 2 servings · Easy",
    ["4 eggs", "2 tomatoes, grated", "1 green pepper, diced", "1 onion, diced", "1 clove garlic", "1 tsp cumin", "Oil, salt, pepper", "Bread to serve"],
    ["Fry the onion and pepper in oil for 5 minutes.", "Add garlic, tomatoes, cumin and salt. Cook 5 minutes until thick.", "Make 4 little wells and crack in the eggs.", "Cover and cook for 4 minutes until the whites set. Serve with bread."]),
  r("lentil-soup", "Lentil soup · شوربة عدس", ["egyptian", "healthy"], "⏱ 35 min · 🍽 4 servings · Easy",
    ["1½ cups yellow lentils, rinsed", "1 onion, chopped", "1 carrot, chopped", "1 potato, chopped", "1 tomato", "1 tsp cumin", "1 litre water or stock", "Lemon, salt, bread to toast"],
    ["Put everything except the lemon in a pot and bring to the boil.", "Simmer for 25 minutes until the lentils fall apart.", "Blend until smooth and season with salt and cumin.", "Serve with lemon and toasted bread pieces."],
    "Freezes well: make a big pot and freeze in single portions for busy thesis days."),
  r("bamya", "Okra stew · بامية باللحمة", ["egyptian"], "⏱ 1 h 30 min · 🍽 4 servings · Medium",
    ["500 g beef or lamb cubes", "500 g frozen okra", "400 g tomato sauce", "1 onion, chopped", "4 cloves garlic", "1 tsp ground coriander", "2 tbsp ghee", "Salt and pepper"],
    ["Brown the meat with the onion in ghee, cover with water and simmer 1 hour until tender.", "Add tomato sauce and okra and simmer 20 minutes.", "Fry garlic and coriander in a little ghee and stir in.", "Serve with rice with vermicelli."]),
  r("roz-shareya", "Rice with vermicelli · رز بالشعرية", ["egyptian", "quick"], "⏱ 25 min · 🍽 4 servings · Easy",
    ["2 cups Egyptian rice, rinsed", "½ cup vermicelli", "2 tbsp butter or ghee", "3 cups hot water", "Salt"],
    ["Melt the butter and fry the vermicelli until golden brown.", "Stir in the rice for 1 minute.", "Add hot water and salt, bring to the boil.", "Cover and cook on the lowest heat for 18 minutes. Rest 5 minutes, then fluff."]),
  r("macarona-bechamel", "Macarona béchamel · مكرونة بشاميل", ["egyptian"], "⏱ 1 h 15 min · 🍽 6 servings · Medium",
    ["500 g penne", "500 g minced beef", "1 onion, chopped", "200 g tomato sauce", "4 tbsp butter", "4 tbsp flour", "1 litre milk", "1 egg", "Salt, pepper, nutmeg"],
    ["Boil the penne until just under done, drain.", "Fry the onion and mince until browned, add tomato sauce, salt and pepper, cook 10 minutes.", "Béchamel: melt butter, stir in flour for 1 minute, whisk in milk until thick, season with nutmeg. Whisk in the egg off the heat.", "Mix a third of the béchamel with the pasta.", "Layer half the pasta, the mince, then the rest of the pasta. Pour over the béchamel.", "Bake at 200°C for 35 minutes until golden."]),
  r("fattah", "Fattah · فتة", ["egyptian"], "⏱ 1 h · 🍽 4 servings · Medium",
    ["500 g beef or lamb, in pieces", "2 cups rice", "2 baladi breads, toasted and broken", "200 g tomato sauce", "6 cloves garlic", "4 tbsp vinegar", "2 tbsp ghee", "Salt, cardamom, bay leaves"],
    ["Boil the meat with cardamom and bay leaves until tender, about 45 minutes. Keep the broth.", "Cook the rice.", "Fry garlic in ghee, add vinegar, then tomato sauce and simmer 5 minutes.", "Soak the bread with a little broth and a spoon of the garlic vinegar.", "Layer bread, rice and sauce, then the meat on top."]),
  r("hawawshi", "Hawawshi · حواوشي", ["egyptian"], "⏱ 35 min · 🍽 4 servings · Easy",
    ["500 g minced beef", "1 onion, grated", "1 green pepper, chopped", "1 tomato, chopped", "Parsley, chili, salt, pepper, 7 spices", "4 baladi breads", "Oil to brush"],
    ["Mix the mince with onion, pepper, tomato, parsley and spices.", "Cut each bread open and spread a thin layer of the mix inside.", "Brush the outside with oil.", "Bake at 220°C for 20 minutes, turning once, until crispy."]),
  r("salata-baladi", "Egyptian salad · سلطة بلدي", ["egyptian", "quick", "healthy"], "⏱ 10 min · 🍽 4 servings · Easy",
    ["3 tomatoes, diced", "2 cucumbers, diced", "1 small onion, diced", "1 green pepper, diced", "Parsley and dill, chopped", "1 lemon, juiced", "2 tbsp olive oil", "Salt and cumin"],
    ["Chop everything small and the same size.", "Dress with lemon, olive oil, salt and a pinch of cumin just before eating."]),
  r("om-ali", "Om Ali · أم علي", ["egyptian", "sweet"], "⏱ 35 min · 🍽 6 servings · Easy",
    ["1 pack puff pastry or croissants", "1 litre milk", "200 ml cream", "4 tbsp sugar", "1 cup mixed nuts and raisins", "Coconut flakes", "Vanilla"],
    ["Bake the pastry until golden, then break into pieces in a baking dish.", "Scatter nuts, raisins and coconut over it.", "Heat milk with sugar and vanilla and pour over.", "Spread cream on top and bake at 200°C for 15 minutes until golden."]),
  r("basbousa", "Basbousa · بسبوسة", ["egyptian", "sweet"], "⏱ 50 min · 🍽 12 pieces · Easy",
    ["2 cups semolina", "1 cup yoghurt", "½ cup sugar", "½ cup melted butter", "1 tsp baking powder", "Almonds to decorate", "Syrup: 1 cup sugar, ¾ cup water, lemon juice"],
    ["Make the syrup: boil sugar and water 10 minutes, add lemon, let it cool.", "Mix semolina, yoghurt, sugar, butter and baking powder.", "Press into a greased tray, score into diamonds and add an almond to each.", "Bake at 180°C for 30 minutes until golden.", "Pour the cool syrup over the hot basbousa."]),
  r("roz-bel-laban", "Rice pudding · رز بلبن", ["egyptian", "sweet"], "⏱ 40 min · 🍽 6 servings · Easy",
    ["½ cup Egyptian rice", "1 litre milk", "½ cup sugar", "1 tbsp cornflour", "Vanilla", "Cinnamon or nuts on top"],
    ["Simmer the rice in 1 cup water until it is absorbed, about 10 minutes.", "Add the milk and cook on low for 25 minutes, stirring often.", "Stir in sugar, vanilla and the cornflour mixed with a little cold milk. Cook 3 minutes.", "Pour into cups, chill, and top with cinnamon or nuts."]),
  r("chicken-shawarma-bowl", "Chicken shawarma bowl", ["quick", "healthy"], "⏱ 25 min · 🍽 2 servings · Easy",
    ["400 g chicken breast, sliced", "2 tbsp yoghurt", "1 tsp each paprika, cumin, garlic powder", "1 lemon", "1 cup rice or bulgur", "Cucumber, tomato, lettuce", "Tahini or garlic sauce"],
    ["Mix chicken with yoghurt, spices, lemon and salt.", "Cook the rice.", "Fry the chicken in a hot pan for 6 minutes until golden.", "Build bowls: rice, salad, chicken, tahini on top."]),
  r("tuna-pasta", "15-minute tuna pasta", ["quick"], "⏱ 15 min · 🍽 2 servings · Easy",
    ["200 g pasta", "1 can tuna", "1 can chopped tomatoes", "2 cloves garlic", "Chili flakes, olive oil, salt", "Parsley or basil"],
    ["Boil the pasta.", "Meanwhile fry garlic and chili in olive oil for 1 minute, add tomatoes and simmer 8 minutes.", "Stir in the tuna and a splash of pasta water.", "Toss with the pasta and herbs."]),
  r("chicken-pasta", "Creamy chicken pasta", ["quick"], "⏱ 30 min · 🍽 4 servings · Easy",
    ["500 g chicken breast, sliced", "400 g penne", "4 cloves garlic, crushed", "250 ml cooking cream", "50 g parmesan, grated", "1 handful spinach", "Salt, pepper, paprika"],
    ["Boil the pasta in salted water.", "Season the chicken and fry in a little oil until golden, about 6 minutes.", "Add garlic for 1 minute, then cream and parmesan.", "Stir in spinach until it wilts.", "Toss with the pasta and serve."]),
  r("egg-wrap", "Cheesy egg wrap", ["quick"], "⏱ 8 min · 🍽 1 serving · Easy",
    ["2 eggs", "1 tortilla or baladi bread", "Handful of cheese", "Tomato and cucumber slices", "Salt and pepper"],
    ["Whisk the eggs with salt and pepper and pour into a hot oiled pan.", "Press the tortilla on top of the egg while it is still wet.", "Flip after 1 minute, add cheese and veg.", "Roll up and eat."]),
  r("overnight-oats", "Overnight oats", ["quick", "healthy", "sweet"], "⏱ 5 min · 🍽 1 serving · Easy",
    ["½ cup oats", "½ cup milk", "3 tbsp yoghurt", "1 tsp honey", "Banana or strawberries", "Nuts on top"],
    ["Mix oats, milk, yoghurt and honey in a jar.", "Leave in the fridge overnight.", "Top with fruit and nuts in the morning."],
    "Make three jars on Sunday night for an easy breakfast all week."),
  r("chicken-rice-tray", "One-tray chicken and potatoes", ["healthy"], "⏱ 50 min · 🍽 4 servings · Easy",
    ["8 chicken pieces", "4 potatoes, in wedges", "2 onions, quartered", "2 carrots", "4 tbsp olive oil", "Paprika, cumin, garlic, salt", "1 lemon"],
    ["Toss everything in one tray with oil, spices and lemon.", "Bake at 200°C for 45 minutes, turning once, until golden.", "Rest 5 minutes and serve with salad."],
    "Almost no washing up: one tray, one bowl."),
];

export const TAG_LABEL: Record<RecipeTag, string> = { egyptian: "🇪🇬 Egyptian", quick: "⚡ Quick", healthy: "🥗 Healthy", sweet: "🍰 Sweet" };

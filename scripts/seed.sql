-- Initial menu seed for Mums Caribbean & English Cuisine.
--
-- Prices below are anchored to the client's current live Uber Eats prices
-- (Medium tier = today's flat price, so no perceived price change), with
-- Small/Large placeholders derived from them. ALL prices here are just
-- starting data — they are fully editable afterwards from /admin/menu,
-- pending the client's real ingredient-cost numbers.
--
-- Run with `npm run db:seed:local` (or `:remote` once deployed).

-- ---------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------
INSERT INTO categories (id, name, slug, description, sort_order, active) VALUES
  ('cat-breakfast', 'Breakfast', 'breakfast', 'Jamaican breakfast plates.', 10, 1),
  ('cat-meals', 'Meals', 'meals', 'Full plates served with rice & peas and sides.', 20, 1),
  ('cat-single-portion', 'Single Portion', 'single-portion', 'Protein only, no sides.', 30, 1),
  ('cat-quick-sides', 'Quick Sides', 'quick-sides', 'Small extras to add to any order.', 40, 1),
  ('cat-light-meals', 'Light Meals', 'light-meals', 'Full portions — great on their own or to share.', 50, 1),
  ('cat-dessert', 'Dessert', 'dessert', 'Homemade Caribbean sweets.', 60, 1),
  ('cat-drinks', 'Drinks', 'drinks', 'Cold drinks and Caribbean favourites.', 70, 1);

-- ---------------------------------------------------------------------
-- Breakfast
-- ---------------------------------------------------------------------
INSERT INTO items (id, category_id, name, slug, description, base_price, has_variants, sort_order) VALUES
  ('item-callaloo-saltfish-breakfast', 'cat-breakfast', 'Callaloo & Saltfish Breakfast', 'callaloo-saltfish-breakfast', 'Steamed callaloo and saltfish, served breakfast-style.', 1300, 1, 10);

INSERT INTO item_variants (id, item_id, size_label, price, is_default, sort_order) VALUES
  ('var-callaloo-saltfish-breakfast-s', 'item-callaloo-saltfish-breakfast', 'Small', 1100, 0, 10),
  ('var-callaloo-saltfish-breakfast-m', 'item-callaloo-saltfish-breakfast', 'Medium', 1300, 1, 20),
  ('var-callaloo-saltfish-breakfast-l', 'item-callaloo-saltfish-breakfast', 'Large', 1550, 0, 30);

-- ---------------------------------------------------------------------
-- Meals (full plates, rice & peas + sides included)
-- ---------------------------------------------------------------------
INSERT INTO items (id, category_id, name, slug, description, base_price, has_variants, sort_order) VALUES
  ('item-mac-cheese-meat-meal', 'cat-meals', 'Macaroni & Cheese with Meat Meal', 'macaroni-cheese-meat-meal', 'Baked macaroni & cheese with your choice of meat, rice & peas and sides.', 1500, 1, 10),
  ('item-jerk-chicken-meal', 'cat-meals', 'Jerk Chicken Meal', 'jerk-chicken-meal', 'Slow-marinated jerk chicken with rice & peas and sides.', 1300, 1, 20),
  ('item-brown-stew-chicken-meal', 'cat-meals', 'Brown Stew Chicken Meal', 'brown-stew-chicken-meal', 'Chicken braised in a rich brown stew sauce, with rice & peas and sides.', 1300, 1, 30),
  ('item-fried-snapper-meal', 'cat-meals', 'Fried Snapper Meal', 'fried-snapper-meal', 'Whole fried snapper with rice & peas and sides.', 1500, 1, 40),
  ('item-callaloo-saltfish-meal', 'cat-meals', 'Callaloo & Saltfish Meal', 'callaloo-saltfish-meal', 'Steamed callaloo and saltfish, served as a full meal with rice & peas.', 1250, 1, 50),
  ('item-coley-fish-meal', 'cat-meals', 'Coley Fish Meal', 'coley-fish-meal', 'Seasoned coley fish with rice & peas and sides.', 1500, 1, 60);

INSERT INTO item_variants (id, item_id, size_label, price, is_default, sort_order) VALUES
  ('var-mac-cheese-meat-meal-s', 'item-mac-cheese-meat-meal', 'Small', 1300, 0, 10),
  ('var-mac-cheese-meat-meal-m', 'item-mac-cheese-meat-meal', 'Medium', 1500, 1, 20),
  ('var-mac-cheese-meat-meal-l', 'item-mac-cheese-meat-meal', 'Large', 1750, 0, 30),

  ('var-jerk-chicken-meal-s', 'item-jerk-chicken-meal', 'Small', 1100, 0, 10),
  ('var-jerk-chicken-meal-m', 'item-jerk-chicken-meal', 'Medium', 1300, 1, 20),
  ('var-jerk-chicken-meal-l', 'item-jerk-chicken-meal', 'Large', 1550, 0, 30),

  ('var-brown-stew-chicken-meal-s', 'item-brown-stew-chicken-meal', 'Small', 1100, 0, 10),
  ('var-brown-stew-chicken-meal-m', 'item-brown-stew-chicken-meal', 'Medium', 1300, 1, 20),
  ('var-brown-stew-chicken-meal-l', 'item-brown-stew-chicken-meal', 'Large', 1550, 0, 30),

  ('var-fried-snapper-meal-s', 'item-fried-snapper-meal', 'Small', 1300, 0, 10),
  ('var-fried-snapper-meal-m', 'item-fried-snapper-meal', 'Medium', 1500, 1, 20),
  ('var-fried-snapper-meal-l', 'item-fried-snapper-meal', 'Large', 1750, 0, 30),

  ('var-callaloo-saltfish-meal-s', 'item-callaloo-saltfish-meal', 'Small', 1050, 0, 10),
  ('var-callaloo-saltfish-meal-m', 'item-callaloo-saltfish-meal', 'Medium', 1250, 1, 20),
  ('var-callaloo-saltfish-meal-l', 'item-callaloo-saltfish-meal', 'Large', 1500, 0, 30),

  ('var-coley-fish-meal-s', 'item-coley-fish-meal', 'Small', 1300, 0, 10),
  ('var-coley-fish-meal-m', 'item-coley-fish-meal', 'Medium', 1500, 1, 20),
  ('var-coley-fish-meal-l', 'item-coley-fish-meal', 'Large', 1750, 0, 30);

-- Protein choice for the Mac & Cheese meal (required, no price change).
INSERT INTO item_modifiers (id, item_id, modifier_group, option_label, price_delta, required, sort_order) VALUES
  ('mod-mac-protein-steak', 'item-mac-cheese-meat-meal', 'Protein choice', 'Peppered Steak', 0, 1, 10),
  ('mod-mac-protein-mutton', 'item-mac-cheese-meat-meal', 'Protein choice', 'Curry Mutton', 0, 1, 20),
  ('mod-mac-protein-oxtail', 'item-mac-cheese-meat-meal', 'Protein choice', 'Oxtail', 0, 1, 30);

-- Rice choice / spice level / extra gravy modifiers shared across the meat & fish meals.
INSERT INTO item_modifiers (id, item_id, modifier_group, option_label, price_delta, required, sort_order) VALUES
  ('mod-jerk-rice-riceandpeas', 'item-jerk-chicken-meal', 'Rice choice', 'Rice & Peas', 0, 1, 10),
  ('mod-jerk-rice-plain', 'item-jerk-chicken-meal', 'Rice choice', 'Plain Rice', 0, 1, 20),
  ('mod-jerk-spice-mild', 'item-jerk-chicken-meal', 'Spice level', 'Mild', 0, 1, 30),
  ('mod-jerk-spice-medium', 'item-jerk-chicken-meal', 'Spice level', 'Medium', 0, 1, 40),
  ('mod-jerk-spice-hot', 'item-jerk-chicken-meal', 'Spice level', 'Hot', 0, 1, 50),
  ('mod-jerk-gravy-extra', 'item-jerk-chicken-meal', 'Extra gravy', 'Add extra gravy', 100, 0, 60),

  ('mod-bstew-rice-riceandpeas', 'item-brown-stew-chicken-meal', 'Rice choice', 'Rice & Peas', 0, 1, 10),
  ('mod-bstew-rice-plain', 'item-brown-stew-chicken-meal', 'Rice choice', 'Plain Rice', 0, 1, 20),
  ('mod-bstew-gravy-extra', 'item-brown-stew-chicken-meal', 'Extra gravy', 'Add extra gravy', 100, 0, 30),

  ('mod-snapper-rice-riceandpeas', 'item-fried-snapper-meal', 'Rice choice', 'Rice & Peas', 0, 1, 10),
  ('mod-snapper-rice-plain', 'item-fried-snapper-meal', 'Rice choice', 'Plain Rice', 0, 1, 20),
  ('mod-snapper-spice-mild', 'item-fried-snapper-meal', 'Spice level', 'Mild', 0, 1, 30),
  ('mod-snapper-spice-medium', 'item-fried-snapper-meal', 'Spice level', 'Medium', 0, 1, 40),
  ('mod-snapper-spice-hot', 'item-fried-snapper-meal', 'Spice level', 'Hot', 0, 1, 50),

  ('mod-coley-rice-riceandpeas', 'item-coley-fish-meal', 'Rice choice', 'Rice & Peas', 0, 1, 10),
  ('mod-coley-rice-plain', 'item-coley-fish-meal', 'Rice choice', 'Plain Rice', 0, 1, 20),
  ('mod-coley-gravy-extra', 'item-coley-fish-meal', 'Extra gravy', 'Add extra gravy', 100, 0, 30);

-- ---------------------------------------------------------------------
-- Single Portion (protein only, no sides)
-- ---------------------------------------------------------------------
INSERT INTO items (id, category_id, name, slug, description, base_price, has_variants, sort_order) VALUES
  ('item-jerk-chicken-single', 'cat-single-portion', 'Jerk Chicken', 'jerk-chicken-single', 'Protein only, no sides.', 1150, 1, 10),
  ('item-brown-stew-chicken-single', 'cat-single-portion', 'Brown Stew Chicken', 'brown-stew-chicken-single', 'Protein only, no sides.', 1150, 1, 20),
  ('item-curry-mutton-single', 'cat-single-portion', 'Curry Mutton', 'curry-mutton-single', 'Protein only, no sides.', 1400, 1, 30),
  ('item-fried-snapper-single', 'cat-single-portion', 'Fried Snapper', 'fried-snapper-single', 'Protein only, no sides.', 1000, 1, 40);

INSERT INTO item_variants (id, item_id, size_label, price, is_default, sort_order) VALUES
  ('var-jerk-chicken-single-s', 'item-jerk-chicken-single', 'Small', 950, 0, 10),
  ('var-jerk-chicken-single-m', 'item-jerk-chicken-single', 'Medium', 1150, 1, 20),
  ('var-jerk-chicken-single-l', 'item-jerk-chicken-single', 'Large', 1400, 0, 30),

  ('var-brown-stew-chicken-single-s', 'item-brown-stew-chicken-single', 'Small', 950, 0, 10),
  ('var-brown-stew-chicken-single-m', 'item-brown-stew-chicken-single', 'Medium', 1150, 1, 20),
  ('var-brown-stew-chicken-single-l', 'item-brown-stew-chicken-single', 'Large', 1400, 0, 30),

  ('var-curry-mutton-single-s', 'item-curry-mutton-single', 'Small', 1200, 0, 10),
  ('var-curry-mutton-single-m', 'item-curry-mutton-single', 'Medium', 1400, 1, 20),
  ('var-curry-mutton-single-l', 'item-curry-mutton-single', 'Large', 1650, 0, 30),

  ('var-fried-snapper-single-s', 'item-fried-snapper-single', 'Small', 850, 0, 10),
  ('var-fried-snapper-single-m', 'item-fried-snapper-single', 'Medium', 1000, 1, 20),
  ('var-fried-snapper-single-l', 'item-fried-snapper-single', 'Large', 1250, 0, 30);

-- ---------------------------------------------------------------------
-- Quick Sides (£1.50-£5) — IA split from the old single "Sides" tab
-- ---------------------------------------------------------------------
INSERT INTO items (id, category_id, name, slug, description, base_price, has_variants, sort_order) VALUES
  ('item-salad', 'cat-quick-sides', 'Salad', 'salad', NULL, 150, 0, 10),
  ('item-coleslaw', 'cat-quick-sides', 'Coleslaw', 'coleslaw', NULL, 180, 0, 20),
  ('item-fried-plantain', 'cat-quick-sides', 'Fried Plantain', 'fried-plantain', NULL, 350, 0, 30),
  ('item-plain-rice-portion', 'cat-quick-sides', 'Plain Rice', 'plain-rice-portion', 'Single portion.', 550, 0, 40),
  ('item-patty', 'cat-quick-sides', 'Patty', 'patty', 'Flaky Caribbean pastry.', 495, 0, 50),
  ('item-dumpling-ackee-saltfish', 'cat-quick-sides', 'Stuffed Dumpling — Ackee & Saltfish', 'dumpling-ackee-saltfish', NULL, 500, 0, 60),
  ('item-dumpling-saltfish', 'cat-quick-sides', 'Stuffed Dumpling — Saltfish', 'dumpling-saltfish', NULL, 415, 0, 70);

INSERT INTO item_modifiers (id, item_id, modifier_group, option_label, price_delta, required, sort_order) VALUES
  ('mod-patty-filling-chicken', 'item-patty', 'Filling', 'Chicken', 0, 1, 10),
  ('mod-patty-filling-lamb', 'item-patty', 'Filling', 'Lamb', 0, 1, 20),
  ('mod-patty-filling-beef', 'item-patty', 'Filling', 'Beef', 0, 1, 30);

-- ---------------------------------------------------------------------
-- Light Meals (£7.50+) — "Full portions, great on their own or to share"
-- ---------------------------------------------------------------------
INSERT INTO items (id, category_id, name, slug, description, base_price, has_variants, sort_order) VALUES
  ('item-rice-and-peas-portion', 'cat-light-meals', 'Rice & Peas', 'rice-and-peas-portion', 'Single portion — full portions, great on their own or to share.', 750, 0, 10),
  ('item-macaroni-cheese-side', 'cat-light-meals', 'Macaroni & Cheese', 'macaroni-cheese-side', 'Full portions — great on their own or to share.', 750, 0, 20),
  ('item-steam-veg', 'cat-light-meals', 'Steam Veg', 'steam-veg', 'Full portions — great on their own or to share.', 750, 0, 30);

-- ---------------------------------------------------------------------
-- Dessert (£4.00-£6.00)
-- ---------------------------------------------------------------------
INSERT INTO items (id, category_id, name, slug, description, base_price, has_variants, sort_order) VALUES
  ('item-bun-and-cheese', 'cat-dessert', 'Bun & Cheese', 'bun-and-cheese', NULL, 400, 0, 10),
  ('item-banana-cake', 'cat-dessert', 'Banana Cake', 'banana-cake', NULL, 450, 0, 20),
  ('item-jamaican-fruit-cake', 'cat-dessert', 'Jamaican Fruit Cake', 'jamaican-fruit-cake', NULL, 500, 0, 30),
  ('item-carrot-cake', 'cat-dessert', 'Carrot Cake', 'carrot-cake', NULL, 500, 0, 40),
  ('item-sweet-potato-pudding', 'cat-dessert', 'Sweet Potato Pudding', 'sweet-potato-pudding', NULL, 550, 0, 50),
  ('item-apple-crumble-custard', 'cat-dessert', 'Apple Crumble & Custard', 'apple-crumble-custard', NULL, 600, 0, 60);

-- ---------------------------------------------------------------------
-- Drinks (£1.50-£6.50)
-- ---------------------------------------------------------------------
INSERT INTO items (id, category_id, name, slug, description, base_price, has_variants, sort_order) VALUES
  ('item-water', 'cat-drinks', 'Water', 'water', NULL, 150, 0, 10),
  ('item-coca-cola', 'cat-drinks', 'Coca-Cola', 'coca-cola', NULL, 200, 0, 20),
  ('item-supermalt', 'cat-drinks', 'Supermalt', 'supermalt', NULL, 250, 0, 30),
  ('item-pineapple-punch', 'cat-drinks', 'Pineapple Punch', 'pineapple-punch', 'House-made.', 400, 0, 40),
  ('item-drip', 'cat-drinks', 'Drip', 'drip', 'House-made.', 450, 0, 50),
  ('item-tropical-rhythm', 'cat-drinks', 'Tropical Rhythm', 'tropical-rhythm', 'House-made.', 650, 0, 60);

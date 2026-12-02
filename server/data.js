// Seed data served by the Node back-end. The browser copies it into localStorage on first run.
const item = (id, name, price, veg, desc, emoji, cat) => ({ id, name, price, veg, desc, emoji, cat, available: true });

module.exports.restaurants = [
  { id: 'r1', name: 'Spice Route Kitchen', cuisine: 'North Indian', emoji: '🍛', rating: 4.5, ratingCount: 120, eta: 30, area: 'Park Street', color: '#c0392b',
    menu: [
      item('r1a', 'Butter Chicken', 320, false, 'Creamy tomato gravy, tandoori chicken', '🍗', 'Mains'),
      item('r1b', 'Paneer Butter Masala', 260, true, 'Cottage cheese in rich cashew gravy', '🧀', 'Mains'),
      item('r1c', 'Dal Makhani', 210, true, 'Slow-cooked black lentils', '🥣', 'Mains'),
      item('r1d', 'Butter Naan', 45, true, 'Soft tandoor-baked bread', '🫓', 'Breads'),
      item('r1e', 'Jeera Rice', 130, true, 'Cumin-scented basmati', '🍚', 'Breads'),
      item('r1f', 'Gulab Jamun (2 pc)', 80, true, 'Warm milk dumplings in syrup', '🍮', 'Desserts') ] },
  { id: 'r2', name: 'Kolkata Biryani House', cuisine: 'Biryani', emoji: '🍚', rating: 4.7, ratingCount: 340, eta: 35, area: 'Esplanade', color: '#b9770e',
    menu: [
      item('r2a', 'Chicken Dum Biryani', 280, false, 'With potato and egg, Kolkata style', '🍗', 'Biryani'),
      item('r2b', 'Mutton Biryani', 380, false, 'Tender mutton, aromatic rice', '🍖', 'Biryani'),
      item('r2c', 'Veg Biryani', 210, true, 'Seasonal vegetables and saffron', '🥕', 'Biryani'),
      item('r2d', 'Chicken Chaap', 220, false, 'Mughlai chicken in white gravy', '🍗', 'Sides'),
      item('r2e', 'Mishti Doi', 70, true, 'Sweet set yoghurt', '🍨', 'Desserts'),
      item('r2f', 'Firni', 90, true, 'Rice pudding with pistachio', '🍮', 'Desserts') ] },
  { id: 'r3', name: 'Wok & Roll', cuisine: 'Chinese', emoji: '🥡', rating: 4.2, ratingCount: 88, eta: 28, area: 'Salt Lake', color: '#1e8449',
    menu: [
      item('r3a', 'Veg Hakka Noodles', 160, true, 'Wok-tossed with crunchy veggies', '🍜', 'Noodles'),
      item('r3b', 'Chicken Hakka Noodles', 190, false, 'Classic street style', '🍜', 'Noodles'),
      item('r3c', 'Chilli Chicken (Dry)', 240, false, 'Spicy, tangy, crispy', '🌶️', 'Starters'),
      item('r3d', 'Veg Manchurian', 180, true, 'Fried balls in garlic sauce', '🥟', 'Starters'),
      item('r3e', 'Fried Rice', 170, true, 'Veg fried rice', '🍚', 'Rice'),
      item('r3f', 'Hot & Sour Soup', 110, true, 'Peppery comfort bowl', '🍲', 'Soups') ] },
  { id: 'r4', name: 'Roll Express', cuisine: 'Street Food', emoji: '🌯', rating: 4.4, ratingCount: 210, eta: 20, area: 'New Market', color: '#d35400',
    menu: [
      item('r4a', 'Egg Chicken Roll', 110, false, 'Kathi roll with egg and chicken', '🌯', 'Rolls'),
      item('r4b', 'Paneer Roll', 100, true, 'Spiced paneer, onions, mint chutney', '🌯', 'Rolls'),
      item('r4c', 'Double Egg Roll', 80, false, 'Two eggs, one great roll', '🥚', 'Rolls'),
      item('r4d', 'Phuchka (6 pc)', 40, true, 'Crispy shells, tamarind water', '🥘', 'Chaat'),
      item('r4e', 'Aloo Chaat', 60, true, 'Tangy potatoes', '🥔', 'Chaat'),
      item('r4f', 'Masala Chai', 25, true, 'Kulhad tea', '☕', 'Drinks') ] },
  { id: 'r5', name: 'Napoli Slice', cuisine: 'Pizza & Italian', emoji: '🍕', rating: 4.3, ratingCount: 150, eta: 40, area: 'Ballygunge', color: '#922b21',
    menu: [
      item('r5a', 'Margherita Pizza', 249, true, 'Tomato, mozzarella, basil', '🍕', 'Pizza'),
      item('r5b', 'Pepperoni Pizza', 359, false, 'Loaded with pepperoni', '🍕', 'Pizza'),
      item('r5c', 'Farmhouse Pizza', 329, true, 'Capsicum, olives, mushroom, corn', '🍄', 'Pizza'),
      item('r5d', 'Penne Arrabbiata', 230, true, 'Spicy tomato sauce', '🍝', 'Pasta'),
      item('r5e', 'Garlic Bread', 120, true, 'Cheesy and toasted', '🥖', 'Sides'),
      item('r5f', 'Tiramisu', 180, true, 'Coffee-soaked layers', '🍰', 'Desserts') ] },
  { id: 'r6', name: 'Green Bowl', cuisine: 'Healthy', emoji: '🥗', rating: 4.1, ratingCount: 64, eta: 25, area: 'Gariahat', color: '#239b56',
    menu: [
      item('r6a', 'Quinoa Power Bowl', 280, true, 'Quinoa, chickpeas, avocado, tahini', '🥗', 'Bowls'),
      item('r6b', 'Grilled Chicken Salad', 300, false, 'Greens, grilled chicken, vinaigrette', '🥗', 'Bowls'),
      item('r6c', 'Hummus & Pita', 190, true, 'Smooth chickpea dip', '🫓', 'Sides'),
      item('r6d', 'Cold Pressed Orange Juice', 120, true, 'No sugar added', '🍊', 'Drinks'),
      item('r6e', 'Berry Smoothie', 160, true, 'Mixed berries and yoghurt', '🫐', 'Drinks') ] }
];

module.exports.coupons = {
  WELCOME50: { desc: '50% off up to ₹100 (min order ₹199)', min: 199, type: 'percent', value: 50, max: 100 },
  FLAT75:    { desc: '₹75 off on orders above ₹399', min: 399, type: 'flat', value: 75 },
  FREEDEL:   { desc: 'Free delivery (min order ₹149)', min: 149, type: 'freedelivery', value: 0 }
};

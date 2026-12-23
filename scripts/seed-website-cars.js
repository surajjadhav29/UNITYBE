/**
 * Seed the 10 public website cars (websiteSlug + image paths from UNITYFE cars.ts).
 * Usage: npm run seed:website-cars
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { connectDB, disconnectDB } = require('../src/config/db');
const { User } = require('../src/models/User');
const { Car } = require('../src/models/Car');

const WEBSITE_CARS = [
  {
    websiteSlug: 'maruti-swift-2019',
    make: 'Maruti Suzuki',
    model: 'Swift VXI',
    year: 2019,
    mileage: 41200,
    fuelType: 'petrol',
    transmission: 'manual',
    price: 545000,
    color: 'Pearl White',
    description:
      'Well-kept hatchback with regular service records. Ideal for city commutes around Pune.',
    images: ['/images/cars/swift.jpg'],
  },
  {
    websiteSlug: 'hyundai-i20-2020',
    make: 'Hyundai',
    model: 'i20 Sportz',
    year: 2020,
    mileage: 36800,
    fuelType: 'petrol',
    transmission: 'manual',
    price: 695000,
    color: 'Polar White',
    description:
      'Single-owner i20 with a clean cabin and recent tyre replacement. Listed directly by the owner.',
    images: ['/images/cars/i20.jpg'],
  },
  {
    websiteSlug: 'honda-city-2018',
    make: 'Honda',
    model: 'City VX',
    year: 2018,
    mileage: 58400,
    fuelType: 'petrol',
    transmission: 'automatic',
    price: 825000,
    color: 'Modern Steel',
    description:
      'Comfortable automatic sedan with Honda reliability. Suitable for highway trips and daily use.',
    images: ['/images/cars/city.jpg'],
  },
  {
    websiteSlug: 'hyundai-verna-2021',
    make: 'Hyundai',
    model: 'Verna SX',
    year: 2021,
    mileage: 29100,
    fuelType: 'petrol',
    transmission: 'automatic',
    price: 1125000,
    color: 'Phantom Black',
    description:
      'Low-kilometre sedan with a premium interior. Owner-listed with clear asking price.',
    images: ['/images/cars/verna.jpg'],
  },
  {
    websiteSlug: 'hyundai-creta-2020',
    make: 'Hyundai',
    model: 'Creta SX',
    year: 2020,
    mileage: 44750,
    fuelType: 'diesel',
    transmission: 'manual',
    price: 1240000,
    color: 'Titan Grey',
    description:
      'Popular family SUV with diesel mileage for Pune-Mumbai runs. Interior is in tidy condition.',
    images: ['/images/cars/creta.jpg'],
  },
  {
    websiteSlug: 'kia-seltos-2022',
    make: 'Kia',
    model: 'Seltos HTX',
    year: 2022,
    mileage: 22300,
    fuelType: 'petrol',
    transmission: 'automatic',
    price: 1490000,
    color: 'Gravity Grey',
    description:
      'Feature-rich compact SUV with automatic transmission. Driven mostly within the city.',
    images: ['/images/cars/seltos.jpg'],
  },
  {
    websiteSlug: 'tata-nexon-2021',
    make: 'Tata',
    model: 'Nexon XZ+',
    year: 2021,
    mileage: 33500,
    fuelType: 'petrol',
    transmission: 'manual',
    price: 975000,
    color: 'Daytona Grey',
    description:
      'Compact SUV with a high seating position and practical boot space. Owner maintained locally.',
    images: ['/images/cars/nexon.jpg'],
  },
  {
    websiteSlug: 'toyota-innova-2017',
    make: 'Toyota',
    model: 'Innova Crysta GX',
    year: 2017,
    mileage: 78200,
    fuelType: 'diesel',
    transmission: 'manual',
    price: 1385000,
    color: 'Silver Mica',
    description:
      'Spacious MPV for family travel. Diesel engine suited for longer trips out of Pune.',
    images: ['/images/cars/innova.jpg'],
  },
  {
    websiteSlug: 'volkswagen-polo-2018',
    make: 'Volkswagen',
    model: 'Polo Highline',
    year: 2018,
    mileage: 51200,
    fuelType: 'petrol',
    transmission: 'manual',
    price: 485000,
    color: 'Flash Red',
    description:
      'Fun-to-drive hatchback with a solid build. Recently serviced at a local workshop.',
    images: ['/images/cars/polo.jpg'],
  },
  {
    websiteSlug: 'skoda-slavia-2022',
    make: 'Skoda',
    model: 'Slavia Style',
    year: 2022,
    mileage: 19800,
    fuelType: 'petrol',
    transmission: 'automatic',
    price: 1320000,
    color: 'Carbon Steel',
    description:
      'Low-kilometre sedan with a roomy cabin. Listed by the original owner in Hinjewadi.',
    images: ['/images/cars/slavia.jpg'],
  },
];

async function main() {
  await connectDB();
  const admin = await User.findOne({ email: 'admin@unityauto.com' });
  if (!admin) {
    throw new Error('Admin user not found. Run npm run seed:admin first.');
  }

  const removed = await Car.deleteMany({});
  console.log(`[seed:website-cars] Cleared ${removed.deletedCount} existing car(s).`);

  for (const row of WEBSITE_CARS) {
    await Car.create({
      ...row,
      showOnWebsite: true,
      status: 'available',
      createdBy: admin._id,
    });
    console.log(`[seed:website-cars] Created ${row.websiteSlug}`);
  }

  const total = await Car.countDocuments({});
  const withImages = await Car.countDocuments({ images: { $exists: true, $not: { $size: 0 } } });
  console.log(`[seed:website-cars] Done. ${total} cars, ${withImages} with images.`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('[seed:website-cars] Failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
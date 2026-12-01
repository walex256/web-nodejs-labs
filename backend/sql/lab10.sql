BEGIN;
SELECT pg_advisory_xact_lock(10, 1);
CREATE SCHEMA IF NOT EXISTS lab10;

CREATE TABLE IF NOT EXISTS lab10.categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS lab10.products (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  amount INTEGER NOT NULL DEFAULT 0 CHECK (amount >= 0),
  category_id INTEGER REFERENCES lab10.categories(id),
  image TEXT,
  description TEXT NOT NULL DEFAULT ''
);
ALTER TABLE lab10.products ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS lab10.orders (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES lab10.products(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lab10.order_items (
  order_id INTEGER NOT NULL REFERENCES lab10.orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES lab10.products(id),
  title VARCHAR(255) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price INTEGER NOT NULL CHECK (price >= 0),
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE IF NOT EXISTS lab10.people (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL
);
CREATE TABLE IF NOT EXISTS lab10.departments (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS lab10.positions (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS lab10.teachers (
  id SERIAL PRIMARY KEY, person_id INTEGER NOT NULL UNIQUE REFERENCES lab10.people(id),
  department_id INTEGER NOT NULL REFERENCES lab10.departments(id),
  position_id INTEGER NOT NULL REFERENCES lab10.positions(id)
);
CREATE TABLE IF NOT EXISTS lab10.buildings (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE, address VARCHAR(255) NOT NULL
);
CREATE TABLE IF NOT EXISTS lab10.rooms (
  id SERIAL PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES lab10.buildings(id),
  name VARCHAR(100) NOT NULL, UNIQUE (building_id, name)
);
CREATE TABLE IF NOT EXISTS lab10.subjects (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS lab10.groups (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS lab10.lesson_types (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS lab10.lessons (
  id SERIAL PRIMARY KEY,
  week INTEGER NOT NULL CHECK (week BETWEEN 1 AND 53),
  day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 7),
  starts_at TIME NOT NULL,
  group_id INTEGER NOT NULL REFERENCES lab10.groups(id),
  room_id INTEGER NOT NULL REFERENCES lab10.rooms(id),
  subject_id INTEGER NOT NULL REFERENCES lab10.subjects(id),
  teacher_id INTEGER NOT NULL REFERENCES lab10.teachers(id),
  type_id INTEGER NOT NULL REFERENCES lab10.lesson_types(id),
  UNIQUE (week, day, starts_at, group_id),
  UNIQUE (week, day, starts_at, room_id),
  UNIQUE (week, day, starts_at, teacher_id)
);

CREATE TABLE IF NOT EXISTS lab10.seed_versions (version INTEGER PRIMARY KEY);
DO $seed$
DECLARE
  department INTEGER;
  position INTEGER;
  building INTEGER;
  person INTEGER;
  teacher INTEGER;
  second_teacher INTEGER;
  subject INTEGER;
  second_subject INTEGER;
  lecture INTEGER;
  practice INTEGER;
  second_building INTEGER;
  group_code TEXT;
  study_group INTEGER;
  room INTEGER;
  second_room INTEGER;
  slot INTEGER := 0;
BEGIN
  INSERT INTO lab10.seed_versions VALUES (1) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN; END IF;

  IF NOT EXISTS (SELECT 1 FROM lab10.products) THEN
    INSERT INTO lab10.categories (name)
    SELECT sample.name
    FROM (VALUES ('Ноутбуки'), ('Телефоны'), ('Аксессуары')) AS sample(name)
    WHERE NOT EXISTS (SELECT 1 FROM lab10.categories c WHERE c.name = sample.name);
    INSERT INTO lab10.products (title, price, amount, category_id, description)
    SELECT sample.title, sample.price, sample.amount, c.id, sample.description
    FROM (VALUES
      ('MacBook Air M2', 11000000, 5, 'Ноутбуки', 'Ноутбук с экраном 13,6 дюйма.'),
      ('Lenovo IdeaPad', 5800000, 7, 'Ноутбуки', 'Ноутбук для учёбы и работы.'),
      ('iPhone 15 Pro', 12000000, 10, 'Телефоны', 'Смартфон с OLED-дисплеем.'),
      ('Samsung Galaxy S24', 9500000, 15, 'Телефоны', 'Смартфон с экраном 6,2 дюйма.'),
      ('AirPods Pro 2', 2400000, 2, 'Аксессуары', 'Наушники с активным шумоподавлением.'),
      ('Кабель USB-C', 50000, 25, 'Аксессуары', 'Кабель для зарядки и передачи данных.'),
      ('Зарядка GaN 65W', 350000, 8, 'Аксессуары', 'Компактное зарядное устройство USB-C.'),
      ('Подставка для ноутбука', 180000, 0, 'Аксессуары', 'Складная подставка.')
    ) AS sample(title, price, amount, category, description)
    JOIN lab10.categories c ON c.name = sample.category;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM lab10.groups) THEN
    INSERT INTO lab10.departments (name) VALUES ('Учебная кафедра') RETURNING id INTO department;
    INSERT INTO lab10.positions (name) VALUES ('Преподаватель') RETURNING id INTO position;
    INSERT INTO lab10.buildings (name, address) VALUES ('Корпус 1', 'Учебный кампус') RETURNING id INTO building;
    INSERT INTO lab10.people (name) VALUES ('Иванов Иван Иванович') RETURNING id INTO person;
    INSERT INTO lab10.teachers (person_id, department_id, position_id)
      VALUES (person, department, position) RETURNING id INTO teacher;
    INSERT INTO lab10.subjects (name) VALUES ('Веб-инженерия') RETURNING id INTO subject;
    INSERT INTO lab10.people (name) VALUES ('Петрова Анна Сергеевна') RETURNING id INTO person;
    INSERT INTO lab10.teachers (person_id, department_id, position_id)
      VALUES (person, department, position) RETURNING id INTO second_teacher;
    INSERT INTO lab10.subjects (name) VALUES ('Базы данных') RETURNING id INTO second_subject;
    INSERT INTO lab10.lesson_types (name) VALUES ('Лекция') RETURNING id INTO lecture;
    INSERT INTO lab10.lesson_types (name) VALUES ('Практика') RETURNING id INTO practice;
    INSERT INTO lab10.lesson_types (name) VALUES ('Лабораторная');
    INSERT INTO lab10.rooms (building_id, name) VALUES (building, '101') RETURNING id INTO room;
    INSERT INTO lab10.buildings (name, address) VALUES ('Корпус 2', 'Учебный кампус') RETURNING id INTO second_building;
    INSERT INTO lab10.rooms (building_id, name) VALUES (second_building, '201') RETURNING id INTO second_room;
    FOREACH group_code IN ARRAY ARRAY['ИТ2401', 'ИТ2402', 'ИТ2403', 'ИТ2404'] LOOP
      slot := slot + 1;
      INSERT INTO lab10.groups (name) VALUES (group_code) RETURNING id INTO study_group;
      INSERT INTO lab10.lessons (week, day, starts_at, group_id, room_id, subject_id, teacher_id, type_id)
        VALUES (1, slot, '08:30', study_group, room, subject, teacher, lecture),
               (2, slot, '10:10', study_group, second_room, second_subject, second_teacher, practice);
    END LOOP;
  END IF;
END
$seed$;
COMMIT;

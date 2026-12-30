import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'data', 'db.json');

// Ensure data folder exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

// Ensure db.json exists
if (!fs.existsSync(DB_PATH)) {
  fs.writeFileSync(DB_PATH, JSON.stringify({ users: [], transactions: [], goals: [], challenges: [] }, null, 2));
}

export function readDB() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading DB, returning empty', err);
    return { users: [], transactions: [], goals: [], challenges: [] };
  }
}

export function writeDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing DB', err);
  }
}

export function getCollection(name) {
  const db = readDB();
  return db[name] || [];
}

export function saveCollection(name, dataArray) {
  const db = readDB();
  db[name] = dataArray;
  writeDB(db);
}

export function insert(collectionName, item) {
  const collection = getCollection(collectionName);
  const newItem = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    createdAt: new Date().toISOString(),
    ...item
  };
  collection.push(newItem);
  saveCollection(collectionName, collection);
  return newItem;
}

export function findById(collectionName, id) {
  const collection = getCollection(collectionName);
  return collection.find(item => item.id === id);
}

export function find(collectionName, predicate) {
  const collection = getCollection(collectionName);
  return collection.filter(predicate);
}

export function findOne(collectionName, predicate) {
  const collection = getCollection(collectionName);
  return collection.find(predicate);
}

export function updateById(collectionName, id, updates) {
  const collection = getCollection(collectionName);
  const index = collection.findIndex(item => item.id === id);
  if (index === -1) return null;
  
  collection[index] = {
    ...collection[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  
  saveCollection(collectionName, collection);
  return collection[index];
}

export function deleteById(collectionName, id) {
  const collection = getCollection(collectionName);
  const filtered = collection.filter(item => item.id !== id);
  if (filtered.length === collection.length) return false;
  saveCollection(collectionName, filtered);
  return true;
}

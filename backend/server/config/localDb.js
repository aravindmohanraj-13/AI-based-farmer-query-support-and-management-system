import fs from 'fs';
import path from 'path';

const DB_FILE = path.resolve('database/localDb.json');

// Ensure db directory exists
const dbDir = path.dirname(DB_FILE);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Initial structure if file doesn't exist
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({
    users: [],
    queries: [],
    experts: [],
    farmers: [],
    admins: [],
    knowledgebase: [],
    crops: [],
    expert_cases: [],
    expert_responses: [],
    otp_verifications: [],
    reminders: [],
    forum_posts: [],
    forum_replies: [],
    government_schemes: [],
    scheme_applications: [],
    farm_records: [],
    chat_messages: [],
    chat_notifications: [],
    feedbacks: [],
    seeds: []
  }, null, 2));
} else {
  // Backwards compatibility migration
  try {
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    let modified = false;
    if (!data.farmers) {
      data.farmers = [];
      modified = true;
    }
    if (!data.admins) {
      data.admins = [];
      modified = true;
    }
    if (!data.crops) {
      data.crops = [];
      modified = true;
    }
    if (!data.expert_cases) {
      data.expert_cases = [];
      modified = true;
    }
    if (!data.expert_responses) {
      data.expert_responses = [];
      modified = true;
    }
    if (!data.otp_verifications) {
      data.otp_verifications = [];
      modified = true;
    }
    if (!data.reminders) {
      data.reminders = [];
      modified = true;
    }
    if (!data.forum_posts) {
      data.forum_posts = [];
      modified = true;
    }
    if (!data.forum_replies) {
      data.forum_replies = [];
      modified = true;
    }
    if (!data.government_schemes || data.government_schemes.length === 0) {
      try {
        const { defaultGovernmentSchemes } = await import('../data/defaultSchemes.js');
        data.government_schemes = defaultGovernmentSchemes;
      } catch (e) {
        data.government_schemes = [];
      }
      modified = true;
    }
    if (!data.scheme_applications) {
      data.scheme_applications = [];
      modified = true;
    }
    if (!data.farm_records) {
      data.farm_records = [];
      modified = true;
    }
    if (!data.chat_messages) {
      data.chat_messages = [];
      modified = true;
    }
    if (!data.chat_notifications) {
      data.chat_notifications = [];
      modified = true;
    }
    if (!data.feedbacks) {
      data.feedbacks = [];
      modified = true;
    }
    if (!data.seeds || data.seeds.length < 35) {
      try {
        const { defaultSeeds } = await import('../data/defaultSeeds.js');
        data.seeds = defaultSeeds;
        modified = true;
      } catch (e) {
        data.seeds = [];
      }
    }
    if (!data.crop_orders) {
      data.crop_orders = [];
      modified = true;
    }
    if (!data.emergency_alerts) {
      data.emergency_alerts = [];
      modified = true;
    }
    if (data.queries && data.queries.some(q => !q.query_type)) {
      data.queries.forEach(q => {
        if (!q.query_type) {
          const conf = q.ai_confidence !== undefined ? q.ai_confidence : q.confidence;
          const isLowConf = conf !== undefined && (conf <= 0.75 || (conf > 1 && conf <= 75));
          const isComplex = q.complexity === 'Complex' || q.status === 'escalated';
          q.query_type = (isComplex || isLowConf) ? 'DIRECT_FARMER' : 'AI_ADVISORY';
          modified = true;
        }
      });
    }
    if (modified) {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    }
  } catch (e) {
    console.error('Migration error:', e);
  }
}

class LocalCollection {
  constructor(collectionName) {
    this.name = collectionName;
  }

  _read() {
    try {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      return JSON.parse(data);
    } catch (e) {
      return { users: [], queries: [], experts: [], farmers: [], knowledgebase: [] };
    }
  }

  _write(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  }

  async find(query = {}) {
    const db = this._read();
    const list = db[this.name] || [];
    return list.filter(item => {
      for (let key in query) {
        const queryVal = String(query[key]);
        if (key === '_id' || key === 'id') {
          if (String(item.id) !== queryVal && String(item._id) !== queryVal) return false;
        } else {
          if (query[key] !== item[key]) return false;
        }
      }
      return true;
    });
  }

  async findOne(query = {}) {
    const db = this._read();
    const list = db[this.name] || [];
    return list.find(item => {
      for (let key in query) {
        const queryVal = String(query[key]);
        if (key === '_id' || key === 'id') {
          if (String(item.id) !== queryVal && String(item._id) !== queryVal) return false;
        } else {
          if (query[key] !== item[key]) return false;
        }
      }
      return true;
    }) || null;
  }

  async findById(id) {
    return this.findOne({ id: String(id) });
  }

  async create(data) {
    const db = this._read();
    if (!db[this.name]) db[this.name] = [];

    const randomId = Math.random().toString(36).substring(2, 9);
    const newItem = {
      id: randomId,
      _id: randomId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...data
    };
    db[this.name].push(newItem);
    this._write(db);
    return newItem;
  }

  async findByIdAndUpdate(id, updateData, options = {}) {
    const db = this._read();
    const list = db[this.name] || [];
    const index = list.findIndex(item => (item.id === String(id) || item._id === String(id)));
    if (index === -1) return null;

    list[index] = {
      ...list[index],
      ...updateData,
      updatedAt: new Date().toISOString()
    };
    db[this.name] = list;
    this._write(db);
    return list[index];
  }

  async updateOne(query, updateData) {
    const db = this._read();
    const list = db[this.name] || [];
    const index = list.findIndex(item => {
      for (let key in query) {
        const queryVal = String(query[key]);
        if (key === '_id' || key === 'id') {
          if (String(item.id) !== queryVal && String(item._id) !== queryVal) return false;
        } else {
          if (query[key] !== item[key]) return false;
        }
      }
      return true;
    });
    if (index === -1) return null;

    list[index] = {
      ...list[index],
      ...updateData,
      updatedAt: new Date().toISOString()
    };
    db[this.name] = list;
    this._write(db);
    return list[index];
  }

  async deleteMany(query = {}) {
    const db = this._read();
    const list = db[this.name] || [];
    if (Object.keys(query).length === 0) {
      db[this.name] = [];
      this._write(db);
      return { deletedCount: list.length };
    }
    const filtered = list.filter(item => {
      for (let key in query) {
        const queryVal = String(query[key]);
        if (key === '_id' || key === 'id') {
          if (String(item.id) === queryVal || String(item._id) === queryVal) return false;
        } else {
          if (query[key] === item[key]) return false;
        }
      }
      return true;
    });
    db[this.name] = filtered;
    this._write(db);
    return { deletedCount: list.length - filtered.length };
  }

  async deleteOne(query = {}) {
    const item = await this.findOne(query);
    if (!item) return { deletedCount: 0 };
    return this.deleteMany({ id: item.id });
  }
}

export const localDb = {
  users: new LocalCollection('users'),
  queries: new LocalCollection('queries'),
  experts: new LocalCollection('experts'),
  farmers: new LocalCollection('farmers'),
  admins: new LocalCollection('admins'),
  knowledgebase: new LocalCollection('knowledgebase'),
  crops: new LocalCollection('crops'),
  expert_cases: new LocalCollection('expert_cases'),
  expert_responses: new LocalCollection('expert_responses'),
  otp_verifications: new LocalCollection('otp_verifications'),
  reminders: new LocalCollection('reminders'),
  forum_posts: new LocalCollection('forum_posts'),
  forum_replies: new LocalCollection('forum_replies'),
  government_schemes: new LocalCollection('government_schemes'),
  scheme_applications: new LocalCollection('scheme_applications'),
  farm_records: new LocalCollection('farm_records'),
  chat_messages: new LocalCollection('chat_messages'),
  chat_notifications: new LocalCollection('chat_notifications'),
  feedbacks: new LocalCollection('feedbacks'),
  seeds: new LocalCollection('seeds'),
  buyers: new LocalCollection('buyers'),
  crop_orders: new LocalCollection('crop_orders'),
  emergency_alerts: new LocalCollection('emergency_alerts')
};

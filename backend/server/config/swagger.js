// Swagger / OpenAPI 3.0.0 Specification for AgriSaarthi AI Backend API
export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'AgriSaarthi AI — Farmer Advisory & Support System API',
    version: '1.0.0',
    description: `
**AgriSaarthi AI Backend REST API Documentation**

AgriSaarthi AI is an intelligent agricultural advisory and field-based expert routing platform designed for farmers, agronomists, and agricultural specialists.

### Key Capabilities:
- **Multimodal AI Advisory**: AI chatbot, plant pathology computer vision, voice query transcription (STT), text-to-speech (TTS), and real-time translation across 6 Indian dialects.
- **Expert Routing & Collaboration**: Automated routing of complex farmer crop issues to verified agronomists, with live chat and diagnostic verification.
- **User Feedbacks & Suggestions**: A dedicated feedback collection pipeline for Farmers and Experts, managed and resolved centrally by Administrators.
- **Marketplace & Government Schemes**: Real-time mandi prices, crop listings, and direct applications for central and state agricultural welfare schemes.

### Support & Inquiries:
- **Email**: [agrisaarthi2@gmail.com](mailto:agrisaarthi2@gmail.com)
    `,
    contact: {
      name: 'AgriSaarthi AI Agricultural Support Team',
      email: 'agrisaarthi2@gmail.com',
      url: process.env.FRONTEND_URL || 'http://localhost:5173'
    },
    license: {
      name: 'Proprietary - AgriSaarthi AI Platform'
    }
  },
  servers: [
    ...(process.env.PUBLIC_BACKEND_URL ? [{
      url: process.env.PUBLIC_BACKEND_URL,
      description: 'Production API Server'
    }] : []),
    {
      url: '/',
      description: 'Current Server Host (Auto-detect)'
    },
    ...(process.env.NODE_ENV !== 'production' ? [{
      url: 'http://localhost:5001',
      description: 'Local Development Server (Port 5001)'
    }] : [])
  ],
  tags: [
    { name: 'Authentication & OTP', description: 'Registration, JWT login, OTP verification, and password management' },
    { name: 'Feedbacks & Suggestions', description: 'Farmer and Expert feedback submissions, admin feedback view and resolution' },
    { name: 'AI Advisory & Multimodal', description: 'Crop disease detection, RAG advisory, STT speech recognition, and translation' },
    { name: 'Plant Assistant AI', description: 'Real-time multilingual plant pathology diagnosis and voice endpoints' },
    { name: 'Queries & Escalation', description: 'Farmer queries, expert resolution, escalation, and query lifecycle' },
    { name: 'Expert & Real-Time Chat', description: 'Agronomist workflows, live chat with farmers, and notification queues' },
    { name: 'Admin Management', description: 'RBAC management for farmers, experts, queries, and file uploads' },
    { name: 'Marketplace & Crops', description: 'Crop listings, buyer interest expressions, and mandi marketplace' },
    { name: 'Government Schemes', description: 'Agricultural subsidy schemes, applications, and status tracking' },
    { name: 'Farmer Reminders', description: 'Fertilizer, watering, and harvest schedule alerts' },
    { name: 'Community Forum', description: 'Peer-to-peer farmer discussions, expert answers, and upvoting' },
    { name: 'Farm Records', description: 'Sowing dates, expenditure, yields, and harvest logs' },
    { name: 'Profile & Onboarding', description: 'Farmer/Expert profile details, land area, crops, and avatar upload' },
    { name: 'Analytics & Knowledge Base', description: 'System health, RAG knowledge articles, and dashboard statistics' }
  ],
  paths: {
    // ----------------------------------------------------
    // AUTHENTICATION & OTP
    // ----------------------------------------------------
    '/api/auth/register': {
      post: {
        tags: ['Authentication & OTP'],
        summary: 'Register a new user (Farmer, Expert, or Admin)',
        description: 'Creates a new user profile with password hashing and auto-generates JWT authentication token.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'email', 'password'],
                properties: {
                  username: { type: 'string', example: 'ramesh_farmer' },
                  fullName: { type: 'string', example: 'Ramesh Kumar' },
                  email: { type: 'string', format: 'email', example: 'ramesh@example.com' },
                  phone: { type: 'string', example: '9876543210' },
                  password: { type: 'string', format: 'password', example: 'Farmer@123' },
                  role: { type: 'string', enum: ['farmer', 'expert', 'admin'], default: 'farmer' },
                  district: { type: 'string', example: 'Palakkad' },
                  state: { type: 'string', example: 'Kerala' },
                  preferredLanguage: { type: 'string', example: 'ml' }
                }
              }
            }
          }
        },
        responses: {
          201: {
            description: 'User registered successfully',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } }
          },
          400: { description: 'Validation error or user already exists' }
        }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication & OTP'],
        summary: 'Authenticate session (Login)',
        description: 'Authenticates username/email and password, returning user object and JWT bearer token.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'farmer' },
                  password: { type: 'string', format: 'password', example: 'password' }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Login successful',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } }
          },
          401: { description: 'Invalid username or password credentials' }
        }
      }
    },
    '/api/auth/me': {
      get: {
        tags: ['Authentication & OTP'],
        summary: 'Get active logged-in user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Active user details',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } }
          },
          401: { description: 'Unauthorized or expired token' }
        }
      }
    },
    '/api/auth/update-password': {
      put: {
        tags: ['Authentication & OTP'],
        summary: 'Change account password',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['currentPassword', 'newPassword'],
                properties: {
                  currentPassword: { type: 'string', format: 'password' },
                  newPassword: { type: 'string', format: 'password' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Password updated successfully' },
          400: { description: 'Incorrect current password or invalid payload' }
        }
      }
    },
    '/api/auth/send-otp': {
      post: {
        tags: ['Authentication & OTP'],
        summary: 'Generate and send OTP for phone or email',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier'],
                properties: {
                  identifier: { type: 'string', example: '9876543210' },
                  type: { type: 'string', enum: ['sms', 'email'], default: 'sms' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'OTP generated and dispatched' }
        }
      }
    },
    '/api/auth/verify-otp': {
      post: {
        tags: ['Authentication & OTP'],
        summary: 'Verify entered OTP code',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier', 'otp'],
                properties: {
                  identifier: { type: 'string', example: '9876543210' },
                  otp: { type: 'string', example: '123456' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'OTP verified successfully' },
          400: { description: 'Invalid or expired OTP' }
        }
      }
    },

    // ----------------------------------------------------
    // FEEDBACKS & SUGGESTIONS
    // ----------------------------------------------------
    '/api/feedbacks': {
      post: {
        tags: ['Feedbacks & Suggestions'],
        summary: 'Submit feedback or suggestion (Farmers & Experts)',
        description: 'Allows farmers and agricultural experts to submit categorized feedback, 1–5 star ratings, suggestions, or bug reports.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'message'],
                properties: {
                  name: { type: 'string', example: 'Ramesh Kumar' },
                  email: { type: 'string', format: 'email', example: 'ramesh@example.com' },
                  phone: { type: 'string', example: '9876543210' },
                  role: { type: 'string', enum: ['Farmer', 'Expert'], default: 'Farmer' },
                  category: { type: 'string', enum: ['General Feedback', 'Suggestion', 'Bug Report', 'Feature Request'], default: 'General Feedback' },
                  rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                  message: { type: 'string', example: 'The AI advisory for paddy crop disease diagnosis was extremely accurate.' }
                }
              }
            }
          }
        },
        responses: {
          201: {
            description: 'Feedback submitted successfully',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Feedback' } } }
          },
          400: { description: 'Missing required fields (name, email, message)' }
        }
      },
      get: {
        tags: ['Feedbacks & Suggestions'],
        summary: 'Get all user feedbacks (Admin Only)',
        description: 'Retrieves all submitted user feedbacks, including sender role (Farmer/Expert), ratings, category, and resolution status.',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Array of submitted feedbacks',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    count: { type: 'integer', example: 12 },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Feedback' }
                    }
                  }
                }
              }
            }
          },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden - requires admin privileges' }
        }
      }
    },
    '/api/feedbacks/{id}/resolve': {
      put: {
        tags: ['Feedbacks & Suggestions'],
        summary: 'Resolve a user feedback (Admin Only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { in: 'path', name: 'id', required: true, schema: { type: 'string' }, description: 'Feedback ID' }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['resolution'],
                properties: {
                  resolution: { type: 'string', example: 'Thank you for reporting this. We have updated our soil salinity models.' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Feedback marked as resolved with response message' },
          404: { description: 'Feedback ID not found' }
        }
      }
    },

    // ----------------------------------------------------
    // AI ADVISORY & MULTIMODAL
    // ----------------------------------------------------
    '/api/ai/advisory': {
      post: {
        tags: ['AI Advisory & Multimodal'],
        summary: 'Submit advisory query to multimodal AI agent',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['query'],
                properties: {
                  query: { type: 'string', example: 'What organic fertilizer should I apply for tomato leaf curl disease?' },
                  image: { type: 'string', description: 'Base64 image or URL of affected plant' },
                  language: { type: 'string', example: 'en' },
                  district: { type: 'string', example: 'Palakkad' },
                  crop: { type: 'string', example: 'Tomato' }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'AI agricultural advisory response with confidence and actionable recommendations',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Query' } } }
          }
        }
      }
    },
    '/api/ai/health': {
      get: {
        tags: ['AI Advisory & Multimodal'],
        summary: 'Check AI LLM Provider health & availability',
        responses: {
          200: {
            description: 'AI model status and connectivity',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    configured: { type: 'boolean', example: true },
                    available: { type: 'boolean', example: true },
                    provider: { type: 'string', example: 'gemini' },
                    model: { type: 'string', example: 'gemini-1.5-flash' }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/api/ai/analyze-image': {
      post: {
        tags: ['AI Advisory & Multimodal'],
        summary: 'Analyze plant pathology from leaf/crop photograph',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['image'],
                properties: {
                  image: { type: 'string', description: 'Base64 image representation' },
                  language: { type: 'string', example: 'en' },
                  context: { type: 'object' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Diagnosis, disease identification, severity, and treatment advice' }
        }
      }
    },
    '/api/ai/translate': {
      post: {
        tags: ['AI Advisory & Multimodal'],
        summary: 'Translate text between English and Indian dialects',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['text', 'targetLanguage'],
                properties: {
                  text: { type: 'string', example: 'Apply neem oil spray in the evening.' },
                  targetLanguage: { type: 'string', example: 'ml', description: 'ta, ml, te, kn, hi, en' },
                  sourceLanguage: { type: 'string', default: 'auto' }
                }
              }
            }
          }
        },
        responses: {
          200: {
            description: 'Translated text',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    translatedText: { type: 'string' },
                    targetLanguage: { type: 'string' }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/api/ai/voice': {
      post: {
        tags: ['AI Advisory & Multimodal'],
        summary: 'Transcribe spoken farmer voice query (STT)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['audio'],
                properties: {
                  audio: { type: 'string', description: 'Base64 encoded audio string' },
                  audioMimeType: { type: 'string', default: 'audio/webm' },
                  language: { type: 'string', example: 'ml' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Transcribed voice-to-text response' }
        }
      }
    },

    // ----------------------------------------------------
    // PLANT ASSISTANT AI
    // ----------------------------------------------------
    '/api/plant-assistant/query': {
      post: {
        tags: ['Plant Assistant AI'],
        summary: 'Query the specialized Real-Time AI Plant Assistant',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['query'],
                properties: {
                  query: { type: 'string', example: 'What causes yellow halos on banana leaves?' },
                  language: { type: 'string', example: 'en' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Plant pathology diagnosis and remedy' }
        }
      }
    },
    '/api/plant-assistant/health': {
      get: {
        tags: ['Plant Assistant AI'],
        summary: 'Plant Assistant service health check',
        responses: {
          200: { description: 'Plant Assistant operational status' }
        }
      }
    },

    // ----------------------------------------------------
    // QUERIES & ESCALATION
    // ----------------------------------------------------
    '/api/queries/my': {
      get: {
        tags: ['Queries & Escalation'],
        summary: 'Get all queries submitted by the logged-in farmer',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Farmer query history',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { type: 'array', items: { $ref: '#/components/schemas/Query' } }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/api/queries/expert': {
      get: {
        tags: ['Queries & Escalation'],
        summary: 'Get queries assigned to the logged-in expert or all queries (Admin/Expert)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Array of assigned expert queries' }
        }
      }
    },
    '/api/queries/resolve/{id}': {
      put: {
        tags: ['Queries & Escalation'],
        summary: 'Resolve farmer query with expert advisory',
        security: [{ bearerAuth: [] }],
        parameters: [
          { in: 'path', name: 'id', required: true, schema: { type: 'string' } }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['response'],
                properties: {
                  response: { type: 'string', example: 'Prune affected branches and apply Bordeaux mixture.' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Query status updated to resolved' }
        }
      }
    },

    // ----------------------------------------------------
    // EXPERT & REAL-TIME CHAT
    // ----------------------------------------------------
    '/api/expert/chat/send': {
      post: {
        tags: ['Expert & Real-Time Chat'],
        summary: 'Send chat message between Farmer and Expert',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['recipientId', 'message'],
                properties: {
                  recipientId: { type: 'string', example: 'user_123' },
                  message: { type: 'string', example: 'The soil moisture sensor indicates 35%.' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Message sent and notification created' }
        }
      }
    },
    '/api/expert/chat/history/{farmerId}': {
      get: {
        tags: ['Expert & Real-Time Chat'],
        summary: 'Get conversation history with specific farmer',
        security: [{ bearerAuth: [] }],
        parameters: [
          { in: 'path', name: 'farmerId', required: true, schema: { type: 'string' } }
        ],
        responses: {
          200: { description: 'Chat message history' }
        }
      }
    },

    // ----------------------------------------------------
    // MARKETPLACE & CROPS
    // ----------------------------------------------------
    '/api/crops': {
      get: {
        tags: ['Marketplace & Crops'],
        summary: 'Browse available mandi crops and harvest listings',
        parameters: [
          { in: 'query', name: 'district', schema: { type: 'string' } },
          { in: 'query', name: 'category', schema: { type: 'string' } }
        ],
        responses: {
          200: { description: 'List of crop sale listings' }
        }
      },
      post: {
        tags: ['Marketplace & Crops'],
        summary: 'Create a new crop listing for sale',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['cropName', 'quantity', 'pricePerKg'],
                properties: {
                  cropName: { type: 'string', example: 'Organic Basmati Rice' },
                  variety: { type: 'string', example: 'Pusa 1121' },
                  quantity: { type: 'number', example: 500, description: 'Quantity in kg' },
                  pricePerKg: { type: 'number', example: 65, description: 'Price in INR per kg' },
                  harvestDate: { type: 'string', format: 'date' },
                  district: { type: 'string', example: 'Palakkad' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Crop listing created' }
        }
      }
    },

    // ----------------------------------------------------
    // GOVERNMENT SCHEMES
    // ----------------------------------------------------
    '/api/schemes': {
      get: {
        tags: ['Government Schemes'],
        summary: 'List all central and state agricultural welfare schemes',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of government schemes' }
        }
      }
    },
    '/api/schemes/apply': {
      post: {
        tags: ['Government Schemes'],
        summary: 'Apply for a government agricultural subsidy or scheme',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['schemeId'],
                properties: {
                  schemeId: { type: 'string', example: 'pm-kisan-2026' },
                  landArea: { type: 'number', example: 2.5 },
                  aadharNumber: { type: 'string', example: '1234-5678-9012' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Scheme application submitted successfully' }
        }
      }
    },
    '/api/schemes/applications/my': {
      get: {
        tags: ['Government Schemes'],
        summary: 'Get all scheme applications for logged-in user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'User applications list' }
        }
      }
    },

    // ----------------------------------------------------
    // FARMER REMINDERS
    // ----------------------------------------------------
    '/api/reminders': {
      get: {
        tags: ['Farmer Reminders'],
        summary: 'Get active reminders for watering, spraying, or harvesting',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of reminders' }
        }
      },
      post: {
        tags: ['Farmer Reminders'],
        summary: 'Create a new crop management reminder',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'date'],
                properties: {
                  title: { type: 'string', example: 'Apply Bio-NPK spray to Cardamom' },
                  date: { type: 'string', format: 'date', example: '2026-10-01' },
                  time: { type: 'string', example: '07:30' },
                  crop: { type: 'string', example: 'Cardamom' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Reminder scheduled' }
        }
      }
    },

    // ----------------------------------------------------
    // COMMUNITY FORUM
    // ----------------------------------------------------
    '/api/forum': {
      get: {
        tags: ['Community Forum'],
        summary: 'List community discussion threads',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Community forum posts' }
        }
      },
      post: {
        tags: ['Community Forum'],
        summary: 'Post a question or topic to the farmer community',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'content'],
                properties: {
                  title: { type: 'string', example: 'Best drip irrigation emitters for coconut trees?' },
                  content: { type: 'string', example: 'Looking for advice on flow rates and clogging prevention.' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Forum thread published' }
        }
      }
    },

    // ----------------------------------------------------
    // FARM RECORDS
    // ----------------------------------------------------
    '/api/farm-records': {
      get: {
        tags: ['Farm Records'],
        summary: 'Get historical farm logs (costs, sowing, harvest)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of farm record entries' }
        }
      },
      post: {
        tags: ['Farm Records'],
        summary: 'Create a farm record entry',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['cropName', 'activity', 'date'],
                properties: {
                  cropName: { type: 'string', example: 'Banana' },
                  activity: { type: 'string', example: 'Fertilizer Application' },
                  date: { type: 'string', format: 'date', example: '2026-09-20' },
                  cost: { type: 'number', example: 1200 },
                  notes: { type: 'string', example: 'Applied organic manure' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Record created' }
        }
      }
    },

    // ----------------------------------------------------
    // PROFILE & ONBOARDING
    // ----------------------------------------------------
    '/api/profile': {
      get: {
        tags: ['Profile & Onboarding'],
        summary: 'Get user profile information',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'User profile object' }
        }
      },
      put: {
        tags: ['Profile & Onboarding'],
        summary: 'Update profile details',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  fullName: { type: 'string', example: 'Ramesh Kumar' },
                  phone: { type: 'string', example: '9876543210' },
                  district: { type: 'string', example: 'Palakkad' },
                  state: { type: 'string', example: 'Kerala' },
                  primaryCrops: { type: 'array', items: { type: 'string' }, example: ['Paddy', 'Coconut'] }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Profile updated' }
        }
      }
    },
    '/api/profile/onboard': {
      put: {
        tags: ['Profile & Onboarding'],
        summary: 'Complete farmer onboarding questionnaire',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['landSize', 'primaryCrop', 'farmingType'],
                properties: {
                  landSize: { type: 'number', example: 3.5 },
                  primaryCrop: { type: 'string', example: 'Paddy' },
                  farmingType: { type: 'string', example: 'Organic' },
                  soilType: { type: 'string', example: 'Alluvial' },
                  irrigationSource: { type: 'string', example: 'Canal' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Onboarding completed and profile marked active' }
        }
      }
    },

    // ----------------------------------------------------
    // ADMIN MANAGEMENT
    // ----------------------------------------------------
    '/api/admin/experts': {
      get: {
        tags: ['Admin Management'],
        summary: 'List all agronomist experts (Admin Only)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of expert accounts' }
        }
      },
      post: {
        tags: ['Admin Management'],
        summary: 'Provision new agricultural expert (Admin Only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fullName', 'email', 'specialization', 'password'],
                properties: {
                  fullName: { type: 'string', example: 'Dr. Mathew Thomas' },
                  email: { type: 'string', format: 'email', example: 'mathew@agrisaarthi.org' },
                  specialization: { type: 'string', example: 'Plant Pathology & Fungal Control' },
                  password: { type: 'string', format: 'password', example: 'Expert@123' },
                  qualifications: { type: 'string', example: 'M.Sc Agriculture, Ph.D' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Expert created' }
        }
      }
    },
    '/api/admin/farmers': {
      get: {
        tags: ['Admin Management'],
        summary: 'List all registered farmers (Admin Only)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'List of registered farmers' }
        }
      }
    },
    '/api/admin/routing-stats': {
      get: {
        tags: ['Admin Management'],
        summary: 'Get multi-factor expert routing engine metrics (Admin Only)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Routing algorithm and workload stats' }
        }
      }
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT authentication token in the format: Bearer <token>'
      }
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'usr_abc123' },
          username: { type: 'string', example: 'ramesh_farmer' },
          fullName: { type: 'string', example: 'Ramesh Kumar' },
          email: { type: 'string', format: 'email', example: 'ramesh@example.com' },
          phone: { type: 'string', example: '9876543210' },
          role: { type: 'string', enum: ['farmer', 'expert', 'admin'], example: 'farmer' },
          district: { type: 'string', example: 'Palakkad' },
          state: { type: 'string', example: 'Kerala' },
          preferredLanguage: { type: 'string', example: 'ml' },
          onboardingCompleted: { type: 'boolean', example: true }
        }
      },
      AuthResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Session authenticated successfully' },
          token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
          user: { $ref: '#/components/schemas/User' }
        }
      },
      Feedback: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'fb_xy782m' },
          name: { type: 'string', example: 'Ramesh Kumar' },
          email: { type: 'string', format: 'email', example: 'ramesh@example.com' },
          phone: { type: 'string', example: '9876543210' },
          role: { type: 'string', enum: ['Farmer', 'Expert'], example: 'Farmer' },
          category: { type: 'string', enum: ['General Feedback', 'Suggestion', 'Bug Report', 'Feature Request'], example: 'Suggestion' },
          rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
          message: { type: 'string', example: 'The advisory features and multilingual support are very helpful.' },
          status: { type: 'string', enum: ['pending', 'resolved'], example: 'pending' },
          resolution: { type: 'string', example: '' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      },
      Query: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'qry_992ab' },
          userId: { type: 'string', example: 'usr_abc123' },
          farmer_name: { type: 'string', example: 'Ramesh Kumar' },
          query: { type: 'string', example: 'Yellow spots on banana leaves' },
          response: { type: 'string', example: 'Prune affected leaves and apply bio-fungicide.' },
          status: { type: 'string', enum: ['PENDING', 'AI_ANSWERED', 'EXPERT_ANSWERED', 'RESOLVED'], example: 'AI_ANSWERED' },
          confidence: { type: 'number', example: 92.5 },
          assignedExpertId: { type: 'string', example: 'exp_551' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      }
    }
  }
};

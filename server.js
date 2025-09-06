const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const app = express();
const port = process.env.PORT || 3000;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueName = `${crypto.randomBytes(8).toString('hex')}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

// File filter to only allow HTML files
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'text/html' || 
      path.extname(file.originalname).toLowerCase() === '.html' ||
      path.extname(file.originalname).toLowerCase() === '.htm') {
    cb(null, true);
  } else {
    cb(new Error('Only HTML files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: fileFilter
});

// Serve static files from uploads directory
app.use('/sites', express.static(uploadsDir));

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

// Body parsing middleware
app.use(express.json());

// Upload endpoint
app.post('/api/upload', upload.single('htmlFile'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Generate a unique ID for the file
    const fileId = crypto.randomBytes(4).toString('hex');
    
    // Create a mapping from ID to filename
    const sitesFile = path.join(__dirname, 'sites.json');
    let sites = {};
    
    if (fs.existsSync(sitesFile)) {
      sites = JSON.parse(fs.readFileSync(sitesFile, 'utf8'));
    }
    
    sites[fileId] = req.file.filename;
    fs.writeFileSync(sitesFile, JSON.stringify(sites, null, 2));
    
    // Return the URL to access the site
    const siteUrl = `${req.protocol}://${req.get('host')}/sites/${fileId}`;
    
    res.json({
      success: true,
      message: 'File uploaded successfully',
      fileId: fileId,
      url: siteUrl,
      filename: req.file.originalname
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Serve HTML files by ID
app.get('/sites/:id', (req, res) => {
  try {
    const sitesFile = path.join(__dirname, 'sites.json');
    
    if (!fs.existsSync(sitesFile)) {
      return res.status(404).send('Site not found');
    }
    
    const sites = JSON.parse(fs.readFileSync(sitesFile, 'utf8'));
    const filename = sites[req.params.id];
    
    if (!filename) {
      return res.status(404).send('Site not found');
    }
    
    const filePath = path.join(uploadsDir, filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).send('Site file not found');
    }
    
    // Set appropriate content type
    res.setHeader('Content-Type', 'text/html');
    
    // Send the HTML file
    res.sendFile(filePath);
  } catch (error) {
    console.error('Serve error:', error);
    res.status(500).send('Internal server error');
  }
});

// Get list of all sites (optional, for admin purposes)
app.get('/api/sites', (req, res) => {
  try {
    const sitesFile = path.join(__dirname, 'sites.json');
    
    if (!fs.existsSync(sitesFile)) {
      return res.json({});
    }
    
    const sites = JSON.parse(fs.readFileSync(sitesFile, 'utf8'));
    res.json(sites);
  } catch (error) {
    console.error('Sites list error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size exceeds 5MB limit' });
    }
  }
  
  res.status(500).json({ error: error.message });
});

app.listen(port, () => {
  console.log(`PARI-- HOST backend running on port ${port}`);
});
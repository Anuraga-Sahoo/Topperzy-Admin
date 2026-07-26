import multer from "multer";
import { Readable } from "stream";

// Memory storage holds the parsed file buffer
const storage = multer.memoryStorage();

// File format filter
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file format. Only JPG, JPEG, PNG, WEBP, and GIF are allowed."), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

export const multerUpload = upload;

/**
 * Adapter helper to run Multer middleware inside Next.js App Router Route Handlers.
 * It reads the Web Request stream, converts it into a Node.js Buffer stream, and invokes Multer.
 *
 * @param {Request} request The Next.js standard Request
 * @param {Function} uploadMiddleware Multer middleware (e.g. upload.single('file'))
 * @returns {Promise<{req: Object, res: Object}>} The Node request containing the parsed file
 */
export async function runMulter(request, uploadMiddleware) {
  return new Promise(async (resolve, reject) => {
    try {
      // 1. Convert Web request stream to standard buffer
      const arrayBuffer = await request.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // 2. Create standard Node Readable stream from the buffer
      const nodeReq = Readable.from(buffer);

      // 3. Map headers and method so Multer can parse it
      nodeReq.headers = {};
      request.headers.forEach((value, key) => {
        nodeReq.headers[key.toLowerCase()] = value;
      });
      nodeReq.method = request.method;
      nodeReq.url = request.url;

      // 4. Create mock HTTP Response
      const nodeRes = {
        setHeader: () => {},
        getHeader: () => {},
        writeHead: () => {},
        end: () => {},
      };

      // 5. Execute Multer middleware
      uploadMiddleware(nodeReq, nodeRes, (err) => {
        if (err) {
          return reject(err);
        }
        resolve({ req: nodeReq, res: nodeRes });
      });
    } catch (err) {
      reject(err);
    }
  });
}

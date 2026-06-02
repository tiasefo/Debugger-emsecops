export async function extractZipFile(zipFile) {
  const arrayBuffer = await zipFile.arrayBuffer();
  const files = [];

  console.log(`Simulating extraction of ${zipFile.name}`);

  files.push({
    path: "extracted/app.js",
    content: `const config = {
  apiKey: 'hardcoded-api-key-12345',
  dbPassword: 'admin123'
};

function getUserData(userId) {
  const query = "SELECT * FROM users WHERE id = '" + userId + "'";
  return db.query(query);
}`,
    extension: "js",
  });

  files.push({
    path: "extracted/utils.py",
    content: `import hashlib

def hash_password(password):
    return hashlib.md5(password.encode()).hexdigest()

def read_file(filename):
    with open('/var/data/' + filename, 'r') as f:
        return f.read()`,
    extension: "py",
  });

  return files;
}

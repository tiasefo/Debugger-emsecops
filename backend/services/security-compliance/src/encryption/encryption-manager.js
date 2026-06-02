const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');
const auditLogger = require('../audit/audit-logger');

class EncryptionManager {
  constructor() {
    this.algorithm = 'aes-256-gcm';
    this.keyDerivation = 'pbkdf2';
    this.keySize = 32; // 256 bits
    this.ivSize = 16; // 128 bits
    this.tagSize = 16; // 128 bits
    this.saltSize = 32; // 256 bits
    this.iterations = 100000;
    this.masterKey = null;
    this.keyRing = new Map();
    this.keyRotationInterval = 90 * 24 * 60 * 60 * 1000; // 90 days
    this.initialized = false;
    this.keyStorePath = path.join(__dirname, '../../keystore');
  }

  async initialize() {
    try {
      // Ensure keystore directory exists
      await fs.mkdir(this.keyStorePath, { recursive: true });
      
      // Load or generate master key
      await this.loadMasterKey();
      
      // Load existing keys from keystore
      await this.loadKeyRing();
      
      // Start key rotation scheduler
      this.startKeyRotation();
      
      this.initialized = true;
      logger.info('Encryption manager initialized successfully', {
        algorithm: this.algorithm,
        keyDerivation: this.keyDerivation,
        keyRotationInterval: this.keyRotationInterval,
        activeKeys: this.keyRing.size
      });
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize encryption manager:', error.message);
      return false;
    }
  }

  async loadMasterKey() {
    try {
      const masterKeyPath = path.join(this.keyStorePath, 'master.key');
      
      try {
        const masterKeyData = await fs.readFile(masterKeyPath);
        this.masterKey = masterKeyData;
        logger.debug('Master key loaded from keystore');
      } catch (error) {
        // Generate new master key
        this.masterKey = crypto.randomBytes(this.keySize);
        await fs.writeFile(masterKeyPath, this.masterKey, { mode: 0o600 });
        logger.info('New master key generated and stored');
      }
    } catch (error) {
      logger.error('Failed to load master key:', error.message);
      throw error;
    }
  }

  async loadKeyRing() {
    try {
      const keyRingPath = path.join(this.keyStorePath, 'keyring.json');
      
      try {
        const keyRingData = await fs.readFile(keyRingPath, 'utf8');
        const keyRing = JSON.parse(keyRingData);
        
        for (const [keyId, keyData] of Object.entries(keyRing)) {
          // Decrypt stored key data with master key
          const decryptedKey = await this.decryptWithMasterKey(keyData.encryptedKey, keyData.iv, keyData.tag);
          
          this.keyRing.set(keyId, {
            ...keyData,
            key: decryptedKey,
            encryptedKey: undefined // Don't keep encrypted version in memory
          });
        }
        
        logger.debug(`Loaded ${this.keyRing.size} keys from keyring`);
      } catch (error) {
        logger.debug('No existing keyring found, starting fresh');
      }
    } catch (error) {
      logger.error('Failed to load keyring:', error.message);
    }
  }

  async saveKeyRing() {
    try {
      const keyRingPath = path.join(this.keyStorePath, 'keyring.json');
      const keyRingData = {};
      
      for (const [keyId, keyData] of this.keyRing) {
        // Encrypt key data with master key
        const { encryptedKey, iv, tag } = await this.encryptWithMasterKey(keyData.key);
        
        keyRingData[keyId] = {
          ...keyData,
          encryptedKey,
          iv,
          tag,
          key: undefined // Don't store unencrypted key
        };
      }
      
      await fs.writeFile(keyRingPath, JSON.stringify(keyRingData, null, 2), { mode: 0o600 });
      logger.debug('Keyring saved to keystore');
    } catch (error) {
      logger.error('Failed to save keyring:', error.message);
      throw error;
    }
  }

  async encryptWithMasterKey(data) {
    if (!this.masterKey) {
      throw new Error('Master key not available');
    }
    
    const iv = crypto.randomBytes(this.ivSize);
    const cipher = crypto.createCipher(this.algorithm, this.masterKey);
    cipher.setAAD(Buffer.from('master-key'));
    
    let encrypted = cipher.update(data, null, 'hex');
    encrypted += cipher.final('hex');
    
    const tag = cipher.getAuthTag();
    
    return {
      encryptedKey: encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex')
    };
  }

  async decryptWithMasterKey(encryptedData, ivHex, tagHex) {
    if (!this.masterKey) {
      throw new Error('Master key not available');
    }
    
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    
    const decipher = crypto.createDecipher(this.algorithm, this.masterKey);
    decipher.setAAD(Buffer.from('master-key'));
    decipher.setAuthTag(tag);
    
    let decrypted = decipher.update(encryptedData, 'hex', null);
    decrypted += decipher.final(null);
    
    return decrypted;
  }

  async generateKey(keyId, purpose = 'general', metadata = {}) {
    try {
      if (this.keyRing.has(keyId)) {
        throw new Error(`Key already exists: ${keyId}`);
      }
      
      const key = crypto.randomBytes(this.keySize);
      const now = Date.now();
      
      const keyData = {
        id: keyId,
        key,
        purpose,
        algorithm: this.algorithm,
        createdAt: now,
        lastUsed: null,
        usageCount: 0,
        expiresAt: now + this.keyRotationInterval,
        status: 'active',
        metadata: {
          ...metadata,
          createdBy: process.env.SERVICE_NAME || 'unknown'
        }
      };
      
      this.keyRing.set(keyId, keyData);
      await this.saveKeyRing();
      
      await this.logEncryptionEvent('key-generated', {
        keyId,
        purpose,
        algorithm: this.algorithm,
        expiresAt: keyData.expiresAt
      });
      
      logger.info('Encryption key generated', {
        keyId,
        purpose,
        expiresAt: new Date(keyData.expiresAt).toISOString()
      });
      
      return keyData;
    } catch (error) {
      logger.error('Failed to generate encryption key:', error.message);
      throw error;
    }
  }

  async rotateKey(keyId) {
    try {
      const existingKey = this.keyRing.get(keyId);
      if (!existingKey) {
        throw new Error(`Key not found: ${keyId}`);
      }
      
      // Generate new key
      const newKey = crypto.randomBytes(this.keySize);
      const now = Date.now();
      
      // Update key data
      const updatedKeyData = {
        ...existingKey,
        key: newKey,
        lastRotated: existingKey.createdAt,
        createdAt: now,
        lastUsed: null,
        usageCount: 0,
        expiresAt: now + this.keyRotationInterval,
        status: 'active'
      };
      
      this.keyRing.set(keyId, updatedKeyData);
      await this.saveKeyRing();
      
      await this.logEncryptionEvent('key-rotated', {
        keyId,
        previousVersion: existingKey.createdAt,
        newVersion: updatedKeyData.createdAt,
        expiresAt: updatedKeyData.expiresAt
      });
      
      logger.info('Encryption key rotated', {
        keyId,
        expiresAt: new Date(updatedKeyData.expiresAt).toISOString()
      });
      
      return updatedKeyData;
    } catch (error) {
      logger.error('Failed to rotate encryption key:', error.message);
      throw error;
    }
  }

  async encrypt(data, keyId = null, additionalData = null) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }
      
      // Use provided key or generate temporary key
      let keyData;
      if (keyId) {
        keyData = this.keyRing.get(keyId);
        if (!keyData) {
          throw new Error(`Key not found: ${keyId}`);
        }
      } else {
        // Generate temporary key for one-time encryption
        keyData = {
          id: 'temp-' + crypto.randomUUID(),
          key: crypto.randomBytes(this.keySize),
          purpose: 'temporary',
          algorithm: this.algorithm,
          createdAt: Date.now(),
          expiresAt: Date.now() + 3600000, // 1 hour
          status: 'active'
        };
      }
      
      const iv = crypto.randomBytes(this.ivSize);
      const cipher = crypto.createCipher(this.algorithm, keyData.key);
      
      // Add additional authenticated data if provided
      if (additionalData) {
        cipher.setAAD(Buffer.from(additionalData));
      }
      
      let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const tag = cipher.getAuthTag();
      
      // Update key usage statistics
      if (this.keyRing.has(keyData.id)) {
        keyData.lastUsed = Date.now();
        keyData.usageCount++;
        this.keyRing.set(keyData.id, keyData);
        await this.saveKeyRing();
      }
      
      const result = {
        encrypted: true,
        algorithm: this.algorithm,
        keyId: keyData.id,
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
        data: encrypted,
        additionalData: additionalData ? Buffer.from(additionalData).toString('hex') : null,
        timestamp: new Date().toISOString()
      };
      
      await this.logEncryptionEvent('data-encrypted', {
        keyId: keyData.id,
        algorithm: this.algorithm,
        dataSize: JSON.stringify(data).length
      });
      
      return result;
    } catch (error) {
      logger.error('Failed to encrypt data:', error.message);
      throw error;
    }
  }

  async decrypt(encryptedData) {
    try {
      if (!encryptedData.encrypted) {
        return encryptedData; // Data is not encrypted
      }
      
      const keyData = this.keyRing.get(encryptedData.keyId);
      if (!keyData) {
        throw new Error(`Key not found: ${encryptedData.keyId}`);
      }
      
      // Check if key has expired
      if (Date.now() > keyData.expiresAt) {
        throw new Error(`Key has expired: ${encryptedData.keyId}`);
      }
      
      const iv = Buffer.from(encryptedData.iv, 'hex');
      const tag = Buffer.from(encryptedData.tag, 'hex');
      
      const decipher = crypto.createDecipher(encryptedData.algorithm, keyData.key);
      
      // Add additional authenticated data if present
      if (encryptedData.additionalData) {
        decipher.setAAD(Buffer.from(encryptedData.additionalData, 'hex'));
      }
      
      decipher.setAuthTag(tag);
      
      let decrypted = decipher.update(encryptedData.data, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      // Update key usage statistics
      keyData.lastUsed = Date.now();
      keyData.usageCount++;
      this.keyRing.set(keyData.id, keyData);
      await this.saveKeyRing();
      
      const result = JSON.parse(decrypted);
      
      await this.logEncryptionEvent('data-decrypted', {
        keyId: encryptedData.keyId,
        algorithm: encryptedData.algorithm,
        dataSize: encryptedData.data.length
      });
      
      return result;
    } catch (error) {
      logger.error('Failed to decrypt data:', error.message);
      throw error;
    }
  }

  async encryptFile(filePath, keyId = null) {
    try {
      const fileData = await fs.readFile(filePath);
      const encryptedData = await this.encrypt(fileData, keyId, filePath);
      
      // Write encrypted file
      const encryptedFilePath = filePath + '.enc';
      await fs.writeFile(encryptedFilePath, JSON.stringify(encryptedData));
      
      await this.logEncryptionEvent('file-encrypted', {
        filePath,
        encryptedFilePath,
        keyId: encryptedData.keyId,
        fileSize: fileData.length
      });
      
      return encryptedFilePath;
    } catch (error) {
      logger.error('Failed to encrypt file:', error.message);
      throw error;
    }
  }

  async decryptFile(encryptedFilePath) {
    try {
      const encryptedData = JSON.parse(await fs.readFile(encryptedFilePath, 'utf8'));
      const decryptedData = await this.decrypt(encryptedData);
      
      // Determine original file path
      const originalFilePath = encryptedFilePath.replace('.enc', '');
      await fs.writeFile(originalFilePath, decryptedData);
      
      await this.logEncryptionEvent('file-decrypted', {
        encryptedFilePath,
        originalFilePath,
        keyId: encryptedData.keyId,
        fileSize: encryptedData.data.length
      });
      
      return originalFilePath;
    } catch (error) {
      logger.error('Failed to decrypt file:', error.message);
      throw error;
    }
  }

  async hashData(data, algorithm = 'sha256') {
    try {
      const hash = crypto.createHash(algorithm);
      hash.update(typeof data === 'string' ? data : JSON.stringify(data));
      return hash.digest('hex');
    } catch (error) {
      logger.error('Failed to hash data:', error.message);
      throw error;
    }
  }

  async verifyHash(data, hash, algorithm = 'sha256') {
    try {
      const computedHash = await this.hashData(data, algorithm);
      return computedHash === hash;
    } catch (error) {
      logger.error('Failed to verify hash:', error.message);
      throw error;
    }
  }

  async generateKeyPair(keyId, keyType = 'rsa', keySize = 2048) {
    try {
      let keyPair;
      
      if (keyType === 'rsa') {
        keyPair = crypto.generateKeyPairSync('rsa', {
          modulusLength: keySize,
          publicKeyEncoding: {
            type: 'spki',
            format: 'pem'
          },
          privateKeyEncoding: {
            type: 'pkcs8',
            format: 'pem'
          }
        });
      } else if (keyType === 'ed25519') {
        keyPair = crypto.generateKeyPairSync('ed25519');
      } else {
        throw new Error(`Unsupported key type: ${keyType}`);
      }
      
      const now = Date.now();
      const keyData = {
        id: keyId,
        type: 'keypair',
        keyType,
        keySize,
        publicKey: keyPair.publicKey,
        privateKey: keyPair.privateKey,
        createdAt: now,
        expiresAt: now + (this.keyRotationInterval * 4), // Longer for keypairs
        status: 'active',
        purpose: 'signing'
      };
      
      this.keyRing.set(keyId, keyData);
      await this.saveKeyRing();
      
      await this.logEncryptionEvent('keypair-generated', {
        keyId,
        keyType,
        keySize,
        expiresAt: keyData.expiresAt
      });
      
      logger.info('Key pair generated', {
        keyId,
        keyType,
        keySize
      });
      
      return keyData;
    } catch (error) {
      logger.error('Failed to generate key pair:', error.message);
      throw error;
    }
  }

  async signData(data, keyId) {
    try {
      const keyData = this.keyRing.get(keyId);
      if (!keyData || keyData.type !== 'keypair') {
        throw new Error(`Signing key not found: ${keyId}`);
      }
      
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      const signature = crypto.sign('sha256', Buffer.from(dataString), keyData.privateKey);
      
      await this.logEncryptionEvent('data-signed', {
        keyId,
        keyType: keyData.keyType,
        dataSize: dataString.length
      });
      
      return signature.toString('base64');
    } catch (error) {
      logger.error('Failed to sign data:', error.message);
      throw error;
    }
  }

  async verifySignature(data, signature, keyId) {
    try {
      const keyData = this.keyRing.get(keyId);
      if (!keyData || keyData.type !== 'keypair') {
        throw new Error(`Verification key not found: ${keyId}`);
      }
      
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      const signatureBuffer = Buffer.from(signature, 'base64');
      
      const isValid = crypto.verify(
        'sha256',
        Buffer.from(dataString),
        keyData.publicKey,
        signatureBuffer
      );
      
      await this.logEncryptionEvent('signature-verified', {
        keyId,
        keyType: keyData.keyType,
        valid: isValid,
        dataSize: dataString.length
      });
      
      return isValid;
    } catch (error) {
      logger.error('Failed to verify signature:', error.message);
      throw error;
    }
  }

  async deriveKey(password, salt = null, keyId = null) {
    try {
      if (!salt) {
        salt = crypto.randomBytes(this.saltSize);
      }
      
      const key = crypto.pbkdf2Sync(
        password,
        salt,
        this.iterations,
        this.keySize,
        'sha256'
      );
      
      if (keyId) {
        const keyData = {
          id: keyId,
          key,
          type: 'derived',
          algorithm: this.keyDerivation,
          salt: salt.toString('hex'),
          iterations: this.iterations,
          createdAt: Date.now(),
          status: 'active',
          purpose: 'password-derived'
        };
        
        this.keyRing.set(keyId, keyData);
        await this.saveKeyRing();
        
        return keyData;
      }
      
      return {
        key,
        salt: salt.toString('hex'),
        iterations: this.iterations
      };
    } catch (error) {
      logger.error('Failed to derive key:', error.message);
      throw error;
    }
  }

  startKeyRotation() {
    // Check for key rotation daily
    setInterval(async () => {
      await this.checkKeyRotation();
    }, 24 * 60 * 60 * 1000); // 24 hours
    
    logger.debug('Key rotation scheduler started');
  }

  async checkKeyRotation() {
    try {
      const now = Date.now();
      const keysToRotate = [];
      
      for (const [keyId, keyData] of this.keyRing) {
        if (keyData.expiresAt && now > keyData.expiresAt) {
          keysToRotate.push(keyId);
        }
      }
      
      for (const keyId of keysToRotate) {
        try {
          await this.rotateKey(keyId);
        } catch (error) {
          logger.error(`Failed to rotate key ${keyId}:`, error.message);
        }
      }
      
      if (keysToRotate.length > 0) {
        logger.info(`Rotated ${keysToRotate.length} expired keys`);
      }
    } catch (error) {
      logger.error('Key rotation check failed:', error.message);
    }
  }

  async revokeKey(keyId, reason = 'manual') {
    try {
      const keyData = this.keyRing.get(keyId);
      if (!keyData) {
        throw new Error(`Key not found: ${keyId}`);
      }
      
      keyData.status = 'revoked';
      keyData.revokedAt = Date.now();
      keyData.revocationReason = reason;
      
      this.keyRing.set(keyId, keyData);
      await this.saveKeyRing();
      
      await this.logEncryptionEvent('key-revoked', {
        keyId,
        reason,
        revokedAt: keyData.revokedAt
      });
      
      logger.info('Key revoked', {
        keyId,
        reason
      });
      
      return keyData;
    } catch (error) {
      logger.error('Failed to revoke key:', error.message);
      throw error;
    }
  }

  async deleteKey(keyId) {
    try {
      const keyData = this.keyRing.get(keyId);
      if (!keyData) {
        throw new Error(`Key not found: ${keyId}`);
      }
      
      if (keyData.status !== 'revoked') {
        throw new Error(`Key must be revoked before deletion: ${keyId}`);
      }
      
      this.keyRing.delete(keyId);
      await this.saveKeyRing();
      
      await this.logEncryptionEvent('key-deleted', {
        keyId,
        deletedAt: Date.now()
      });
      
      logger.info('Key deleted', { keyId });
      
      return true;
    } catch (error) {
      logger.error('Failed to delete key:', error.message);
      throw error;
    }
  }

  // Getters and utility methods
  getKey(keyId) {
    return this.keyRing.get(keyId);
  }

  getAllKeys() {
    return Array.from(this.keyRing.values());
  }

  getActiveKeys() {
    return Array.from(this.keyRing.values()).filter(key => key.status === 'active');
  }

  getKeysByPurpose(purpose) {
    return Array.from(this.keyRing.values()).filter(key => key.purpose === purpose);
  }

  async getKeyUsageStats(keyId) {
    const keyData = this.keyRing.get(keyId);
    if (!keyData) {
      throw new Error(`Key not found: ${keyId}`);
    }
    
    return {
      keyId,
      purpose: keyData.purpose,
      createdAt: keyData.createdAt,
      lastUsed: keyData.lastUsed,
      usageCount: keyData.usageCount,
      expiresAt: keyData.expiresAt,
      status: keyData.status
    };
  }

  async generateEncryptionReport() {
    try {
      const keys = this.getAllKeys();
      const report = {
        timestamp: new Date().toISOString(),
        summary: {
          totalKeys: keys.length,
          activeKeys: keys.filter(k => k.status === 'active').length,
          revokedKeys: keys.filter(k => k.status === 'revoked').length,
          expiredKeys: keys.filter(k => Date.now() > k.expiresAt).length
        },
        byPurpose: {},
        byType: {},
        byAlgorithm: {},
        upcomingExpirations: [],
        usageStats: {
          totalUsage: 0,
          averageUsage: 0,
          mostUsed: null,
          leastUsed: null
        }
      };
      
      let totalUsage = 0;
      let mostUsed = null;
      let leastUsed = null;
      
      for (const key of keys) {
        // By purpose
        report.byPurpose[key.purpose] = (report.byPurpose[key.purpose] || 0) + 1;
        
        // By type
        const keyType = key.type || 'symmetric';
        report.byType[keyType] = (report.byType[keyType] || 0) + 1;
        
        // By algorithm
        report.byAlgorithm[key.algorithm] = (report.byAlgorithm[key.algorithm] || 0) + 1;
        
        // Upcoming expirations (within 30 days)
        const daysUntilExpiration = (key.expiresAt - Date.now()) / (24 * 60 * 60 * 1000);
        if (daysUntilExpiration > 0 && daysUntilExpiration <= 30) {
          report.upcomingExpirations.push({
            keyId: key.id,
            purpose: key.purpose,
            expiresAt: key.expiresAt,
            daysUntilExpiration: Math.round(daysUntilExpiration)
          });
        }
        
        // Usage stats
        totalUsage += key.usageCount || 0;
        
        if (!mostUsed || (key.usageCount || 0) > (mostUsed.usageCount || 0)) {
          mostUsed = { keyId: key.id, usageCount: key.usageCount || 0 };
        }
        
        if (!leastUsed || (key.usageCount || 0) < (leastUsed.usageCount || 0)) {
          leastUsed = { keyId: key.id, usageCount: key.usageCount || 0 };
        }
      }
      
      report.usageStats.totalUsage = totalUsage;
      report.usageStats.averageUsage = keys.length > 0 ? totalUsage / keys.length : 0;
      report.usageStats.mostUsed = mostUsed;
      report.usageStats.leastUsed = leastUsed;
      
      // Sort upcoming expirations
      report.upcomingExpirations.sort((a, b) => a.daysUntilExpiration - b.daysUntilExpiration);
      
      return report;
    } catch (error) {
      logger.error('Failed to generate encryption report:', error.message);
      throw error;
    }
  }

  async logEncryptionEvent(eventType, details) {
    try {
      await auditLogger.logSecurityEvent(eventType, {
        user: { id: 'encryption-service' },
        resource: {
          type: 'encryption',
          id: details.keyId || 'unknown',
          action: eventType
        },
        outcome: 'success',
        ...details
      });
    } catch (error) {
      logger.error('Failed to log encryption event:', error.message);
    }
  }

  async cleanup() {
    try {
      await this.saveKeyRing();
      this.keyRing.clear();
      this.masterKey = null;
      this.initialized = false;
      
      logger.info('Encryption manager cleaned up');
    } catch (error) {
      logger.error('Failed to cleanup encryption manager:', error.message);
    }
  }
}

module.exports = new EncryptionManager();

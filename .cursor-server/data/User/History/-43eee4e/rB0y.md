# Installation Node.js pour GaLSEN24 TV Scheduler

## Méthode recommandée : Snap

Node.js est installé via snap. Pour l'utiliser :

```bash
# Vérifier l'installation
/snap/bin/node --version
/snap/bin/npm --version

# Ajouter au PATH (optionnel, pour utiliser juste "node")
echo 'export PATH="/snap/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

## Utilisation

Une fois Node.js installé, vous pouvez générer la programmation :

```bash
cd /home/ubuntu/webtv-pro
npm run build-schedule
```

Ou directement :

```bash
/snap/bin/node scheduler/build.js
```

## Alternative : NVM (Node Version Manager)

Si vous préférez NVM :

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
```

---

**Note** : Le script `build-schedule` utilise `/snap/bin/node` par défaut pour fonctionner immédiatement.

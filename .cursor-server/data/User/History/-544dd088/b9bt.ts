import axios from 'axios'
import { firebaseEnabled, fbList, fbAdd, fbSet, fbDelete } from './firebase'

// Configuration axios avec support du base path /grille/
// Utiliser directement /api pour le proxy Vite (ignore BASE_URL pour les API)
const baseURL = '/api'
const api = axios.create({ baseURL })

export const provider = {
  async listPrograms(){ if(firebaseEnabled()){ const list = await fbList('programs'); try{ await api.post('/programs:import', list) }catch{} return list } const {data}=await api.get('/api/programs'); return data },
  async listCategories(){ if(firebaseEnabled()){ const list = await fbList('categories'); try{ await api.post('/categories:import', list) }catch{} return list } const {data}=await api.get('/api/categories'); return data },
  async createProgram(payload:any){ if(firebaseEnabled()){ const res = await fbAdd('programs', payload); try{ await api.post('/programs', res) }catch{} return res } const {data}=await api.post('/api/programs', payload); return data },
  async updateProgram(id:string, payload:any){ if(firebaseEnabled()){ const res = await fbSet('programs', id, payload); try{ await api.put('/programs/'+id, res) }catch{} return res } const {data}=await api.put('/api/programs/'+id, payload); return data },
  async deleteProgram(id:string){ if(firebaseEnabled()){ await fbDelete('programs', id); try{ await api.delete('/programs/'+id) }catch{} return {ok:true} } const {data}=await api.delete('/api/programs/'+id); return data },
  async createCategory(payload:any){ if(firebaseEnabled()){ const res = await fbAdd('categories', payload); try{ await api.post('/categories', res) }catch{} return res } const {data}=await api.post('/api/categories', payload); return data },
  async updateCategory(id:string, payload:any){ if(firebaseEnabled()){ const res = await fbSet('categories', id, payload); try{ await api.put('/categories/'+id, res) }catch{} return res } const {data}=await api.put('/api/categories/'+id, payload); return data },
  async deleteCategory(id:string){ if(firebaseEnabled()){ await fbDelete('categories', id); try{ await api.delete('/api/categories/'+id) }catch{} return {ok:true} } const {data}=await api.delete('/api/categories/'+id); return data },
}

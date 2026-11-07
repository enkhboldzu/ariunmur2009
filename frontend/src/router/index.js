import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '../pages/HomePage.vue'
import VocabPage from '../pages/VocabPage.vue'
import StudyPage from '../pages/StudyPage.vue'

const routes = [
  { path: '/', component: HomePage },
  { path: '/vocab', component: VocabPage },
  { path: '/study', component: StudyPage },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})

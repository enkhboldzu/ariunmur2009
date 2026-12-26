import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '../pages/HomePage.vue'
import VocabPage from '../pages/VocabPage.vue'
import StudyPage from '../pages/StudyPage.vue'
import FlashcardsPage from '../pages/FlashcardsPage.vue'

const routes = [
  { path: '/', component: HomePage },
  { path: '/vocab', component: VocabPage },
  { path: '/study', component: StudyPage },
  { path: '/flashcards', component: FlashcardsPage },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})

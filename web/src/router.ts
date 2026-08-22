import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";

/**
 * SPEC §9. Three route levels is the cap — a fourth is a maze. Lessons are
 * anchors within a topic, not routes of their own; the topic sheet is a query
 * param so an open sheet is linkable.
 */
const routes: RouteRecordRaw[] = [
  { path: "/", name: "landing", component: () => import("@/pages/LandingPage.vue") },
  { path: "/why-this-order", name: "why", component: () => import("@/pages/WhyPage.vue") },
  { path: "/roadmap", name: "map", component: () => import("@/pages/MapPage.vue") },
  {
    path: "/roadmap/:slug",
    name: "domain",
    component: () => import("@/pages/DomainPage.vue"),
    props: true
  },
  { path: "/hardware", name: "hardware", component: () => import("@/pages/HardwarePage.vue") },
  { path: "/profile", name: "profile", component: () => import("@/pages/ProfilePage.vue") },
  { path: "/about", name: "about", component: () => import("@/pages/AboutPage.vue") },
  { path: "/:pathMatch(.*)*", name: "not-found", component: () => import("@/pages/NotFound.vue") }
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    // Opening or closing a topic sheet must not throw the page back to the top.
    if (to.path === from.path) return false;
    return { top: 0 };
  }
});

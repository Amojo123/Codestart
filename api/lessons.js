const lessons = require("../data/lessons.json");

// GET /api/lessons        -> all lesson summaries
// GET /api/lessons?q=loop -> search
// GET /api/lessons?id=x   -> one full lesson
module.exports = (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET" });
  const { id, q } = req.query;
  if (id) {
    const lesson = lessons.find((l) => l.id === id);
    return lesson ? res.status(200).json(lesson) : res.status(404).json({ error: "Lesson not found" });
  }
  const term = String(q || "").toLowerCase();
  const list = lessons
    .filter((l) => JSON.stringify(l).toLowerCase().includes(term))
    .map(({ id, track, title }) => ({ id, track, title }));
  res.status(200).json(list);
};

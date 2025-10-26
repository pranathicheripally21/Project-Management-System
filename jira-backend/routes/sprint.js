const express = require("express");
const router = express.Router();

let sprints = [];

router.get("/", (req, res) => {
 res.json(sprints);
 });

router.post("/", (req, res) => {
 const newSprint = {
  id: Date.now(),
name: req.body.name,
    duration: req.body.duration,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    goal: req.body.goal,
    status: "Planned", 
    };
   sprints.push(newSprint);
  res.json(newSprint);
 });

 router.put("/:id", (req, res) => {
  const sprintId = parseInt(req.params.id);
   let sprint = sprints.find((s) => s.id === sprintId);

   if (!sprint) return res.status(404).send("Sprint not found");
   sprint = { ...sprint, ...req.body };
   sprints = sprints.map((s) => (s.id === sprintId ? sprint : s));

   res.json(sprint);
 });

 router.delete("/:id", (req, res) => {
   const { id } = req.params;
  sprints = sprints.filter(s => s.id != id);
   res.json({ message: "Sprint deleted" });
 });

module.exports = router;


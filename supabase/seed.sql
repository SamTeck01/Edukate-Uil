-- seed.sql — PLACEHOLDER academic data. Replace with the client's real
-- department and course list before launch (see ARCHITECTURE.md open question 1).
insert into departments (name) values
  ('Chemistry'),('Physics'),('Mathematics'),('Computer Science'),
  ('Statistics'),('Geology'),('Archaeology and Anthropology')
on conflict do nothing;

-- Example courses so screens can be developed; mark clearly as sample data.
insert into courses (code, title, department_id, level, semester)
select v.code, v.title, d.id, v.level, v.sem::semester_t
from (values
  ('CHM 101','General Chemistry I','Chemistry',100,'first'),
  ('PHY 101','General Physics I','Physics',100,'first'),
  ('MAT 111','Elementary Mathematics I','Mathematics',100,'first'),
  ('CSC 102','Introduction to Computing','Computer Science',100,'second')
) as v(code,title,dept,level,sem)
join departments d on d.name = v.dept
on conflict (code) do nothing;

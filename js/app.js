// Configuración de MockAPI
const API_USERS = "https://6914a5d03746c71fe0491ee5.mockapi.io/api/v1/users";
const API_COURSES = "https://6914a5d03746c71fe0491ee5.mockapi.io/api/v1/courses";
const API_ENROLLMENTS = "https://6914c1f43746c71fe04982af.mockapi.io/api/v1/enrollements";


// 
const LOCAL_COURSES_KEY = "localCourses_v1";

const getLocalCourses = () => {
  const raw = localStorage.getItem(LOCAL_COURSES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
};

const saveLocalCourses = (courses) => {
  localStorage.setItem(LOCAL_COURSES_KEY, JSON.stringify(courses));
};

const generateId = () => Date.now().toString();


// Utilidades generales
const getCurrentUser = () => {
  const raw = localStorage.getItem("currentUser");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

const setCurrentUser = (user) => {
  localStorage.setItem("currentUser", JSON.stringify(user));
};

const logout = () => {
  localStorage.removeItem("currentUser");
  window.location.href = "index.html";
};

const isAdmin = (user) => user && user.role === "ADMIN";

// Render dinámico del menú según rol
const renderMenu = () => {
  const menu = document.querySelector("#menuLinks");
  if (!menu) return;

  menu.innerHTML = "";
  const user = getCurrentUser();

  const addItem = (href, text, id) => {
    const li = document.createElement("li");
    li.className = "nav-item";
    const a = document.createElement("a");
    a.className = "nav-link";
    a.href = href;
    if (id) a.id = id;
    a.textContent = text;
    li.appendChild(a);
    menu.appendChild(li);
  };

  if (!user) {
    addItem("login.html", "Login");
    addItem("register.html", "Registro");
  } else if (isAdmin(user)) {
    addItem("admin.html", "Panel ADMIN");
    addItem("courses.html", "Ver cursos");
    addItem("#", "Cerrar sesión", "linkLogout");
  } else {
    addItem("courses.html", "Cursos");
    addItem("#misCursosSection", "Mis cursos");
    addItem("#", "Cerrar sesión", "linkLogout");
  }

  const logoutLink = document.querySelector("#linkLogout");
  if (logoutLink) {
    logoutLink.addEventListener("click", (e) => {
      e.preventDefault();
      logout();
    });
  }
};

// ---- LÓGICA LOGIN ----
const initLogin = () => {
  const form = document.querySelector("#formLogin");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.querySelector("#loginEmail").value.trim();
    const password = document.querySelector("#loginPassword").value.trim();

    if (!email || !password) {
      alert("Completá email y contraseña.");
      return;
    }

    // Usuario ADMIN por defecto (sin depender de MockAPI)
    if (email === "admin@admin.com" && password === "admin123") {
      const adminUser = {
        id: "0",
        nombre: "Administrador",
        email,
        role: "ADMIN",
      };
      setCurrentUser(adminUser);
      alert("Bienvenido, ADMIN.");
      window.location.href = "admin.html";
      return;
    }

    try {
      const resp = await fetch(API_USERS);
      const users = await resp.json();
      const user = users.find(
        (u) => u.email === email && u.password === password
      );

      if (!user) {
        alert("Credenciales inválidas.");
        return;
      }

      setCurrentUser(user);
      alert("Login correcto.");
      if (isAdmin(user)) {
        window.location.href = "admin.html";
      } else {
        window.location.href = "courses.html";
      }
    } catch (error) {
      console.error(error);
      alert("Error al intentar iniciar sesión.");
    }
  });
};

// ---- LÓGICA REGISTRO ----
const initRegister = () => {
  const form = document.querySelector("#formRegister");
  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const nombre = document.querySelector("#regNombre").value.trim();
    const email = document.querySelector("#regEmail").value.trim();
    const password = document.querySelector("#regPassword").value.trim();

    if (!nombre || !email || !password) {
      alert("Completá todos los campos.");
      return;
    }

    const nuevoUsuario = {
      nombre,
      email,
      password,
      role: "USER",
    };

    try {
      const resp = await fetch(API_USERS, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(nuevoUsuario),
      });

      const creado = await resp.json();
      setCurrentUser(creado);
      alert("Registro correcto. Ya podés inscribirte a los cursos.");
      window.location.href = "courses.html";
    } catch (error) {
      console.error(error);
      alert("Error al registrarse.");
    }
  });
};

// ---- LÓGICA CURSOS (USUARIO) ----
const renderCourses = (courses) => {
  const grid = document.querySelector("#coursesGrid");
  if (!grid) return;
  grid.innerHTML = "";

  if (!courses.length) {
    grid.innerHTML = '<div class="col-12"><p>No hay cursos disponibles.</p></div>';
    return;
  }

  courses.forEach((course) => {
    const col = document.createElement("div");
    col.className = "col-md-4 mb-3";

    const card = document.createElement("div");
    card.className = "card h-100 shadow-sm";

    const body = document.createElement("div");
    body.className = "card-body d-flex flex-column";

    const title = document.createElement("h5");
    title.className = "card-title";
    title.textContent = course.nombre;

    const desc = document.createElement("p");
    desc.className = "card-text";
    desc.textContent = course.descripcion;

    const info = document.createElement("p");
    info.className = "card-text text-muted";
    info.textContent = `Duración: ${course.duracion} | Cupos: ${course.cupos}`;

    const btn = document.createElement("button");
    btn.className = "btn btn-primary mt-auto";
    btn.textContent = "Inscribirme";
    btn.addEventListener("click", () => {
      inscribirseEnCurso(course.id);
    });

    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(info);
    body.appendChild(btn);

    card.appendChild(body);
    col.appendChild(card);
    grid.appendChild(col);
  });
};

const renderMisCursos = (inscripciones, courses) => {
  const cont = document.querySelector("#misCursosLista");
  if (!cont) return;

  cont.innerHTML = "";

  const aprobadas = inscripciones.filter((i) => i.estado === "aprobado");
  if (!aprobadas.length) {
    cont.innerHTML =
      '<p class="text-muted">Todavía no tenés inscripciones aprobadas.</p>';
    return;
  }

  aprobadas.forEach((insc) => {
    const curso = courses.find((c) => c.id == insc.courseId);
    const nombreCurso = curso ? curso.nombre : "Curso desconocido";

    const item = document.createElement("div");
    item.className = "list-group-item d-flex justify-content-between align-items-center";
    item.textContent = nombreCurso;

    const badge = document.createElement("span");
    badge.className = "badge badge-success badge-estado";
    badge.textContent = "APROBADO";
    item.appendChild(badge);

    cont.appendChild(item);
  });
};

const inscribirseEnCurso = async (courseId) => {
  const user = getCurrentUser();
  if (!user) {
    alert("Tenés que iniciar sesión para inscribirte.");
    window.location.href = "login.html";
    return;
  }

  const nuevaInsc = {
    userId: user.id,
    courseId,
    estado: "pendiente",
  };

  try {
    await fetch(API_ENROLLMENTS, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(nuevaInsc),
    });
    alert("Inscripción enviada. Quedará pendiente de aprobación.");
  } catch (error) {
    console.error(error);
    alert("Error al inscribirse.");
  }
};

const initCourses = async () => {
  const user = getCurrentUser();
  if (!user) {
    alert("Iniciá sesión para ver los cursos.");
    window.location.href = "login.html";
    return;
  }

  try {
    const respCursos = await fetch(API_COURSES);
    const courses = await respCursos.json();

    renderCourses(courses);

    const respInsc = await fetch(API_ENROLLMENTS);
    const inscripciones = await respInsc.json();
    const misInsc = inscripciones.filter((i) => i.userId == user.id);
    renderMisCursos(misInsc, courses);
  } catch (error) {
    console.warn("Error cargando cursos desde la API, usando datos locales si existen.", error);
    try {
      const courses = getLocalCourses();
      renderCourses(courses);
      const inscripciones = [];
      const misInsc = inscripciones.filter((i) => i.userId == user.id);
      renderMisCursos(misInsc, courses);
    } catch (err) {
      console.error(err);
      alert("Error al cargar cursos.");
    }
  }
};

// ---- LÓGICA ADMIN ----
const limpiarFormCurso = () => {
  const idInput = document.querySelector("#cursoId");
  const nombre = document.querySelector("#cursoNombre");
  const duracion = document.querySelector("#cursoDuracion");
  const cupos = document.querySelector("#cursoCupos");
  const desc = document.querySelector("#cursoDescripcion");
  if (idInput) idInput.value = "";
  if (nombre) nombre.value = "";
  if (duracion) duracion.value = "";
  if (cupos) cupos.value = "";
  if (desc) desc.value = "";
};

const cargarCursoEnForm = (curso) => {
  document.querySelector("#cursoId").value = curso.id;
  document.querySelector("#cursoNombre").value = curso.nombre;
  document.querySelector("#cursoDuracion").value = curso.duracion;
  document.querySelector("#cursoCupos").value = curso.cupos;
  document.querySelector("#cursoDescripcion").value = curso.descripcion;
};

const renderTablaCursos = (courses) => {
  const tbody = document.querySelector("#tablaCursos");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!courses.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = "No hay cursos cargados.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  courses.forEach((c) => {
    const tr = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.textContent = c.nombre;
    const tdDur = document.createElement("td");
    tdDur.textContent = c.duracion;
    const tdCup = document.createElement("td");
    tdCup.textContent = c.cupos;
    const tdDesc = document.createElement("td");
    tdDesc.textContent = c.descripcion;

    const tdAcc = document.createElement("td");

    const btnEdit = document.createElement("button");
    btnEdit.className = "btn btn-sm btn-outline-secondary mr-1";
    btnEdit.textContent = "Editar";
    btnEdit.addEventListener("click", () => cargarCursoEnForm(c));

    const btnDel = document.createElement("button");
    btnDel.className = "btn btn-sm btn-outline-danger";
    btnDel.textContent = "Eliminar";
    btnDel.addEventListener("click", () => eliminarCurso(c.id));

    tdAcc.appendChild(btnEdit);
    tdAcc.appendChild(btnDel);

    tr.appendChild(tdNombre);
    tr.appendChild(tdDur);
    tr.appendChild(tdCup);
    tr.appendChild(tdDesc);
    tr.appendChild(tdAcc);
    tbody.appendChild(tr);
  });
};

function renderTablaUsuarios(users) {
  const t = document.querySelector("#tablaUsuarios tbody");
  t.innerHTML = "";

  users.forEach(u => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${u.id}</td>
      <td>${u.nombre}</td>
      <td>${u.email}</td>
      <td>${u.role}</td>
      <td>
        <button class="btn btn-primary btn-sm" onclick="editarUsuario(${u.id})">Editar</button>
        <button class="btn btn-danger btn-sm" onclick="eliminarUsuario(${u.id})">Eliminar</button>
      </td>
    `;

    t.appendChild(tr);
  });
};

function editarUsuario(id) {
  const u = window._usuarios.find(x => x.id == id);
  if (!u) return;

  document.querySelector("#usrId").value = u.id;
  document.querySelector("#usrNombre").value = u.nombre;
  document.querySelector("#usrEmail").value = u.email;
  document.querySelector("#usrPassword").value = u.password;
  document.querySelector("#usrRole").value = u.role;
}

async function eliminarUsuario(id) {
  if (!confirm("¿Seguro deseas borrar este usuario?")) return;

  await fetch(API_USERS + "/" + id, { method: "DELETE" });

  cargarDatosAdmin();
}


const renderTablaInscripciones = (inscripciones, users, courses) => {
  const tbody = document.querySelector("#tablaInscripciones");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!inscripciones.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 4;
    td.textContent = "No hay inscripciones registradas.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  inscripciones.forEach((insc) => {
    const tr = document.createElement("tr");

    const user = users.find((u) => u.id == insc.userId);
    const curso = courses.find((c) => c.id == insc.courseId);

    const tdAlumno = document.createElement("td");
    tdAlumno.textContent = user ? user.nombre : "Alumno desconocido";

    const tdCurso = document.createElement("td");
    tdCurso.textContent = curso ? curso.nombre : "Curso desconocido";

    const tdEstado = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge badge-estado";

    switch (insc.estado) {
      case "aprobado":
        badge.classList.add("badge-success");
        badge.textContent = "APROBADO";
        break;
      case "rechazado":
        badge.classList.add("badge-danger");
        badge.textContent = "RECHAZADO";
        break;
      default:
        badge.classList.add("badge-warning");
        badge.textContent = "PENDIENTE";
    }

    tdEstado.appendChild(badge);

    const tdAcciones = document.createElement("td");

    const btnAprobar = document.createElement("button");
    btnAprobar.className = "btn btn-sm btn-success mr-1";
    btnAprobar.textContent = "Aprobar";
    btnAprobar.addEventListener("click", () =>
      actualizarEstadoInscripcion(insc.id, "aprobado")
    );

    const btnRechazar = document.createElement("button");
    btnRechazar.className = "btn btn-sm btn-danger";
    btnRechazar.textContent = "Rechazar";
    btnRechazar.addEventListener("click", () =>
      actualizarEstadoInscripcion(insc.id, "rechazado")
    );

    tdAcciones.appendChild(btnAprobar);
    tdAcciones.appendChild(btnRechazar);

    tr.appendChild(tdAlumno);
    tr.appendChild(tdCurso);
    tr.appendChild(tdEstado);
    tr.appendChild(tdAcciones);

    tbody.appendChild(tr);
  });
};



const actualizarDashboard = (inscripciones) => {
  const totalPend = inscripciones.filter((i) => i.estado === "pendiente").length;
  const totalAprob = inscripciones.filter((i) => i.estado === "aprobado").length;
  const totalRech = inscripciones.filter((i) => i.estado === "rechazado").length;

  const total = totalPend + totalAprob + totalRech || 1; // evitar división por cero

  const porcentaje = (valor) => Math.round((valor * 100) / total);

  const nPend = document.querySelector("#dashPendientes");
  const nApro = document.querySelector("#dashAprobadas");
  const nRech = document.querySelector("#dashRechazadas");

  if (nPend) nPend.textContent = totalPend;
  if (nApro) nApro.textContent = totalAprob;
  if (nRech) nRech.textContent = totalRech;

  const bPend = document.querySelector("#barPendientes");
  const bApro = document.querySelector("#barAprobadas");
  const bRech = document.querySelector("#barRechazadas");

  if (bPend) bPend.style.width = porcentaje(totalPend) + "%";
  if (bApro) bApro.style.width = porcentaje(totalAprob) + "%";
  if (bRech) bRech.style.width = porcentaje(totalRech) + "%";
};

const eliminarCurso = async (id) => {
  if (!confirm("¿Eliminar curso?")) return;
  try {
    await fetch(API_COURSES + "/" + id, { method: "DELETE" });
    await cargarDatosAdmin();
  } catch (error) {
    console.error(error);
    alert("Error al eliminar curso.");
  }
};

const guardarCurso = async (event) => {
  event.preventDefault();
  const id = document.querySelector("#cursoId").value.trim();
  const nombre = document.querySelector("#cursoNombre").value.trim();
  const duracion = document.querySelector("#cursoDuracion").value.trim();
  const cupos = document.querySelector("#cursoCupos").value.trim();
  const descripcion = document.querySelector("#cursoDescripcion").value.trim();

  if (!nombre || !duracion || !cupos || !descripcion) {
    alert("Completá todos los datos del curso.");
    return;
  }
  const curso = { nombre, duracion, cupos: Number(cupos), descripcion };

  const isEdit = Boolean(id);

  try {
    if (isEdit) {
      await fetch(API_COURSES + "/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(curso),
      });
    } else {
      await fetch(API_COURSES, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(curso),
      });
    }

    limpiarFormCurso();
    await cargarDatosAdmin();
  } catch (error) {
    console.warn("API de cursos inaccesible, guardando localmente.", error);
    try {
      const local = getLocalCourses();
      if (isEdit) {
        const idx = local.findIndex((c) => c.id == id);
        if (idx > -1) {
          local[idx] = { ...local[idx], ...curso };
        }
      } else {
        const nuevo = { id: generateId(), ...curso };
        local.push(nuevo);
      }
      saveLocalCourses(local);
      limpiarFormCurso();
      await cargarDatosAdmin();
    } catch (err) {
      console.error(err);
      alert("Error al guardar curso.");
    }
  }
};

async function guardarUsuario(e) {
  e.preventDefault();

  const id = document.querySelector("#usrId").value;
  const nombre = document.querySelector("#usrNombre").value;
  const email = document.querySelector("#usrEmail").value;
  const password = document.querySelector("#usrPassword").value;
  const role = document.querySelector("#usrRole").value;

  const data = { nombre, email, password, role };

  let metodo = "POST";
  let url = API_USERS;

  if (id) {
    metodo = "PUT";
    url = API_USERS + "/" + id;
  }

  await fetch(url, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });

  e.target.reset();
  cargarDatosAdmin();
};


async function actualizarEstadoInscripcion(id, estado) {
  try {
    const r1 = await fetch(API_ENROLLMENTS + "/" + id);
    const insc = await r1.json();

    const r2 = await fetch(API_ENROLLMENTS + "/" + id, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado })
    });
    if (!r2.ok) throw new Error("Error actualizando inscripción");

    if (estado === "aprobado") {
      const r3 = await fetch(API_COURSES + "/" + insc.courseId);
      const curso = await r3.json();

      const nuevoCupo = Math.max(0, parseInt(curso.cupos) - 1);

      const r4 = await fetch(API_COURSES + "/" + insc.courseId, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...curso, cupos: nuevoCupo })
      });

      if (!r4.ok) throw new Error("Error actualizando cupos");
    }

    await cargarDatosAdmin();

  } catch (err) {
    console.error(err);
    alert("Error al actualizar inscripción y cupos: " + err.message);
  }
}

const cargarDatosAdmin = async () => {
  try {
    const [respCursos, respUsers, respInsc] = await Promise.all([
      fetch(API_COURSES),
      fetch(API_USERS),
      fetch(API_ENROLLMENTS),
    ]);

    const courses = await respCursos.json();
    const users = await respUsers.json();
    const inscripciones = await respInsc.json();

    window._usuarios = users;
    renderTablaUsuarios(users);
    renderTablaCursos(courses);
    renderTablaInscripciones(inscripciones, users, courses);
    actualizarDashboard(inscripciones);
  } catch (error) {
    console.warn("Error cargando datos desde la API, usando datos locales cuando sea posible.", error);
    try {
      const courses = getLocalCourses();
      const users = [];
      const inscripciones = [];

      window._usuarios = users;
      window._cursos = courses;
      window._inscripciones = inscripciones;
      renderTablaUsuarios(users);
      renderTablaCursos(courses);
      renderTablaInscripciones(inscripciones, users, courses);
      actualizarDashboard(inscripciones);
    } catch (err) {
      console.error(err);
      alert("Error al cargar datos de administración.");
    }
  }
};


const initAdmin = () => {
  const user = getCurrentUser();
  if (!user || !isAdmin(user)) {
    alert("Acceso solo para ADMIN.");
    window.location.href = "login.html";
    return;
  }

  const formCurso = document.querySelector("#formCurso");
  if (formCurso) {
    formCurso.addEventListener("submit", guardarCurso);
  }
  const formUsuario = document.querySelector("#formUsuario");
  if (formUsuario) {
    formUsuario.addEventListener("submit", guardarUsuario);
  }


  const btnNuevo = document.querySelector("#btnNuevoCurso");
  if (btnNuevo) {
    btnNuevo.addEventListener("click", (e) => {
      e.preventDefault();
      limpiarFormCurso();
    });
  }

  cargarDatosAdmin();
};

// Inicialización según página
document.addEventListener("DOMContentLoaded", () => {
  renderMenu();
  const page = document.body.dataset.page;

  switch (page) {
    case "login":
      initLogin();
      break;
    case "register":
      initRegister();
      break;
    case "courses":
      initCourses();
      break;
    case "admin":
      initAdmin();
      break;
    default:
      // home
      break;
  }
});

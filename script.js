// script.js - Lógica para o Projeto Wayne Enterprises To-Do List

// Elementos DOM
const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const filterButtons = document.querySelectorAll('.filter-btn');
const localStorageBtn = document.getElementById('localStorageBtn');
const apiBtn = document.getElementById('apiBtn');
const editModal = document.getElementById('editModal');
const editTaskInput = document.getElementById('editTaskInput');
const closeModal = document.getElementById('closeModal');
const cancelEdit = document.getElementById('cancelEdit');
const saveEdit = document.getElementById('saveEdit');
const notification = document.getElementById('notification');
const currentYearElement = document.getElementById('currentYear');

// Elementos de estatísticas
const totalTasksElement = document.getElementById('totalTasks');
const pendingTasksElement = document.getElementById('pendingTasks');
const completedTasksElement = document.getElementById('completedTasks');

// Estado da aplicação
let tasks = [];
let currentFilter = 'all';
let currentPersistence = 'localStorage';
let taskToEdit = null;

// Constantes para a API simulada
const API_SIMULATION_DELAY = 500; // 0.5 segundos de delay para simular API
const API_TASKS_KEY = 'wayneApiTasks'; // Chave para simular armazenamento em API

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    // Definir ano atual no footer
    currentYearElement.textContent = new Date().getFullYear();
    
    // Carregar tarefas do método de persistência atual
    loadTasks();
    
    // Configurar event listeners
    setupEventListeners();
    
    // Atualizar estatísticas
    updateStats();
    
    // Mostrar mensagem de boas-vindas
    setTimeout(() => {
        showNotification('Bem-vindo ao Sistema de Tarefas da Wayne Enterprises!', 'success');
    }, 500);
});

// Configuração dos event listeners
function setupEventListeners() {
    // Adicionar tarefa
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
    
    // Filtros
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            currentFilter = button.dataset.filter;
            renderTasks();
        });
    });
    
    // Persistência
    localStorageBtn.addEventListener('click', () => {
        setPersistence('localStorage');
        showNotification('Modo Local Storage ativado. Dados salvos localmente.', 'success');
    });
    
    apiBtn.addEventListener('click', () => {
        setPersistence('api');
        showNotification('Modo API ativado. Dados sincronizados com servidor (simulação).', 'success');
    });
    
    // Modal de edição
    closeModal.addEventListener('click', closeEditModal);
    cancelEdit.addEventListener('click', closeEditModal);
    saveEdit.addEventListener('click', saveTaskEdit);
    
    // Fechar modal com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && editModal.classList.contains('active')) {
            closeEditModal();
        }
    });
}

// Adicionar nova tarefa
function addTask() {
    const taskText = taskInput.value.trim();
    
    if (!taskText) {
        showNotification('Por favor, digite uma tarefa', 'error');
        taskInput.focus();
        return;
    }
    
    if (taskText.length > 100) {
        showNotification('A tarefa deve ter no máximo 100 caracteres', 'warning');
        return;
    }
    
    const newTask = {
        id: Date.now(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: null
    };
    
    // Adicionar à lista
    tasks.unshift(newTask); // Adiciona no início para tarefas novas aparecerem primeiro
    taskInput.value = '';
    
    // Salvar, renderizar e atualizar estatísticas
    saveTasks();
    renderTasks();
    updateStats();
    
    showNotification('Tarefa adicionada com sucesso', 'success');
    taskInput.focus();
}

// Renderizar tarefas na lista
function renderTasks() {
    // Filtrar tarefas de acordo com o filtro atual
    let filteredTasks = tasks;
    
    if (currentFilter === 'pending') {
        filteredTasks = tasks.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(task => task.completed);
    }
    
    // Limpar lista
    taskList.innerHTML = '';
    
    // Se não houver tarefas, mostrar estado vazio
    if (filteredTasks.length === 0) {
        let message = '';
        let subMessage = '';
        
        if (currentFilter === 'all') {
            message = 'Nenhuma tarefa encontrada';
            subMessage = 'Adicione sua primeira tarefa usando o campo ao lado';
        } else if (currentFilter === 'pending') {
            message = 'Nenhuma tarefa pendente';
            subMessage = 'Parabéns! Todas as tarefas estão concluídas';
        } else if (currentFilter === 'completed') {
            message = 'Nenhuma tarefa concluída';
            subMessage = 'Complete suas tarefas para vê-las aqui';
        }
        
        taskList.innerHTML = `
            <li class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <h3>${message}</h3>
                <p>${subMessage}</p>
            </li>
        `;
        return;
    }
    
    // Adicionar tarefas filtradas à lista
    filteredTasks.forEach(task => {
        const taskItem = document.createElement('li');
        taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskItem.dataset.id = task.id;
        
        taskItem.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
            <span class="task-text">${task.text}</span>
            <div class="task-actions">
                <button class="task-btn edit" title="Editar tarefa">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="task-btn delete" title="Excluir tarefa">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        // Adicionar event listeners para os botões da tarefa
        const checkbox = taskItem.querySelector('.task-checkbox');
        const editBtn = taskItem.querySelector('.edit');
        const deleteBtn = taskItem.querySelector('.delete');
        
        checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));
        editBtn.addEventListener('click', () => openEditModal(task.id));
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
        
        taskList.appendChild(taskItem);
    });
}

// Alternar estado de conclusão da tarefa
function toggleTaskCompletion(id) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    
    if (taskIndex !== -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        tasks[taskIndex].updatedAt = new Date().toISOString();
        
        saveTasks();
        renderTasks();
        updateStats();
        
        const status = tasks[taskIndex].completed ? 'concluída' : 'pendente';
        const message = tasks[taskIndex].completed 
            ? `"${tasks[taskIndex].text.substring(0, 30)}..." concluída!` 
            : `"${tasks[taskIndex].text.substring(0, 30)}..." marcada como pendente`;
        
        showNotification(message, 'success');
    }
}

// Abrir modal de edição
function openEditModal(id) {
    const task = tasks.find(task => task.id === id);
    
    if (task) {
        taskToEdit = id;
        editTaskInput.value = task.text;
        editModal.classList.add('active');
        editTaskInput.focus();
        editTaskInput.select();
    }
}

// Fechar modal de edição
function closeEditModal() {
    editModal.classList.remove('active');
    taskToEdit = null;
    editTaskInput.value = '';
}

// Salvar edição da tarefa
function saveTaskEdit() {
    if (!taskToEdit) return;
    
    const taskText = editTaskInput.value.trim();
    
    if (!taskText) {
        showNotification('O texto da tarefa não pode estar vazio', 'error');
        editTaskInput.focus();
        return;
    }
    
    if (taskText.length > 100) {
        showNotification('A tarefa deve ter no máximo 100 caracteres', 'warning');
        return;
    }
    
    const taskIndex = tasks.findIndex(task => task.id === taskToEdit);
    
    if (taskIndex !== -1) {
        tasks[taskIndex].text = taskText;
        tasks[taskIndex].updatedAt = new Date().toISOString();
        
        saveTasks();
        renderTasks();
        closeEditModal();
        
        showNotification('Tarefa atualizada com sucesso', 'success');
    }
}

// Excluir tarefa
function deleteTask(id) {
    const task = tasks.find(task => task.id === id);
    if (!task) return;
    
    if (!confirm(`Tem certeza que deseja excluir a tarefa "${task.text}"?`)) {
        return;
    }
    
    tasks = tasks.filter(task => task.id !== id);
    
    saveTasks();
    renderTasks();
    updateStats();
    
    showNotification('Tarefa excluída com sucesso', 'success');
}

// Atualizar estatísticas
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    
    totalTasksElement.textContent = total;
    pendingTasksElement.textContent = pending;
    completedTasksElement.textContent = completed;
    
    // Animar mudanças nas estatísticas
    [totalTasksElement, pendingTasksElement, completedTasksElement].forEach(el => {
        el.style.transform = 'scale(1.1)';
        setTimeout(() => {
            el.style.transform = 'scale(1)';
        }, 300);
    });
}

// Definir método de persistência
function setPersistence(method) {
    currentPersistence = method;
    
    // Atualizar UI dos botões de persistência
    if (method === 'localStorage') {
        localStorageBtn.classList.add('active');
        apiBtn.classList.remove('active');
    } else {
        apiBtn.classList.add('active');
        localStorageBtn.classList.remove('active');
    }
    
    // Recarregar tarefas do novo método de persistência
    loadTasks();
}

// Salvar tarefas (localStorage ou API simulada)
async function saveTasks() {
    if (currentPersistence === 'localStorage') {
        // Salvar no Local Storage
        localStorage.setItem('wayneTasks', JSON.stringify(tasks));
    } else {
        // Simulação de API - com delay para simular requisição
        showNotification('Sincronizando com servidor...', 'warning');
        
        try {
            // Simular delay de rede
            await new Promise(resolve => setTimeout(resolve, API_SIMULATION_DELAY));
            
            // Em uma implementação real, faríamos uma chamada fetch() aqui
            // Para simulação, usamos localStorage com uma chave diferente
            localStorage.setItem(API_TASKS_KEY, JSON.stringify(tasks));
            
            // Mostrar notificação de sucesso
            setTimeout(() => {
                showNotification('Tarefas sincronizadas com sucesso!', 'success');
            }, API_SIMULATION_DELAY);
            
        } catch (error) {
            console.error('Erro ao sincronizar com API:', error);
            showNotification('Erro ao sincronizar com servidor', 'error');
        }
    }
}

// Carregar tarefas
async function loadTasks() {
    if (currentPersistence === 'localStorage') {
        // Carregar do Local Storage
        const storedTasks = localStorage.getItem('wayneTasks');
        tasks = storedTasks ? JSON.parse(storedTasks) : [];
        
        // Ordenar por data de criação (mais recentes primeiro)
        tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
        // Simulação de API - com delay para simular requisição
        showNotification('Carregando tarefas do servidor...', 'warning');
        
        try {
            // Simular delay de rede
            await new Promise(resolve => setTimeout(resolve, API_SIMULATION_DELAY));
            
            // Em uma implementação real, faríamos uma chamada fetch() aqui
            // Para simulação, usamos localStorage com uma chave diferente
            const storedTasks = localStorage.getItem(API_TASKS_KEY);
            
            if (storedTasks) {
                tasks = JSON.parse(storedTasks);
                
                // Ordenar por data de criação (mais recentes primeiro)
                tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            } else {
                // Dados de exemplo para primeira execução (corrigido)
                tasks = [
                    { 
                        id: 1, 
                        text: 'Revisar relatório financeiro trimestral', 
                        completed: true, 
                        createdAt: '2023-10-01T10:00:00Z',
                        updatedAt: '2023-10-02T14:30:00Z'
                    },
                    { 
                        id: 2, 
                        text: 'Preparar apresentação para reunião de acionistas', 
                        completed: false, 
                        createdAt: '2023-10-05T14:30:00Z',
                        updatedAt: null
                    },
                    { 
                        id: 3, 
                        text: 'Aprovar novos projetos de pesquisa e desenvolvimento', 
                        completed: false, 
                        createdAt: '2023-10-10T09:15:00Z',
                        updatedAt: null
                    },
                    { 
                        id: 4, 
                        text: 'Revisar contratos com fornecedores', 
                        completed: true, 
                        createdAt: '2023-10-15T16:45:00Z',
                        updatedAt: '2023-10-16T09:20:00Z'
                    },
                    { 
                        id: 5, 
                        text: 'Agendar visita às instalações de Gotham', 
                        completed: false, 
                        createdAt: '2023-10-20T11:20:00Z',
                        updatedAt: null
                    }
                ];
                
                // Salvar os dados de exemplo
                localStorage.setItem(API_TASKS_KEY, JSON.stringify(tasks));
                console.log('Tarefas de exemplo carregadas para a API simulada');
            }
            
            // Mostrar notificação de sucesso
            setTimeout(() => {
                showNotification('Tarefas carregadas do servidor com sucesso!', 'success');
            }, API_SIMULATION_DELAY);
            
        } catch (error) {
            console.error('Erro ao carregar da API:', error);
            showNotification('Erro ao carregar tarefas do servidor', 'error');
            tasks = []; // Definir array vazio em caso de erro
        }
    }
    
    renderTasks();
    updateStats();
}

// Mostrar notificação
function showNotification(message, type = 'success') {
    // Remover notificação anterior se existir
    notification.classList.remove('show', 'success', 'error', 'warning');
    
    // Definir conteúdo e tipo
    notification.textContent = message;
    notification.className = 'notification';
    notification.classList.add(type);
    
    // Adicionar ícone com base no tipo
    let icon = '';
    switch(type) {
        case 'success':
            icon = 'check-circle';
            break;
        case 'error':
            icon = 'exclamation-circle';
            break;
        case 'warning':
            icon = 'exclamation-triangle';
            break;
        default:
            icon = 'info-circle';
    }
    
    notification.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
    
    // Mostrar notificação
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Esconder após 3 segundos
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Funções auxiliares para debug (opcional)
function debugTasks() {
    console.log('Tarefas atuais:', tasks);
    console.log('Filtro atual:', currentFilter);
    console.log('Persistência atual:', currentPersistence);
}

// Exportar funções para debug (se necessário)
if (typeof window !== 'undefined') {
    window.debugTasks = debugTasks;
}
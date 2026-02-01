/**
 * @file index.js
 * @description Núcleo del Proyecto World {PW}. 
 * Sistema de carga modular para Staff, Tickets, Roles y Auditoría.
 */

const { 
    Client, 
    GatewayIntentBits, 
    REST, 
    Routes, 
    Collection, 
    Events, 
    EmbedBuilder,
    MessageFlags 
} = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

// --- GESTIÓN DE CONFIGURACIÓN ---
const configPath = path.join(__dirname, 'config.json');
let CONFIG;

function loadConfig() {
    try {
        const rawData = fs.readFileSync(configPath, 'utf8');
        CONFIG = JSON.parse(rawData);
    } catch (error) {
        console.error('Error crítico al leer config.json:', error.message);
        process.exit(1);
    }
}

function saveConfig() {
    try {
        fs.writeFileSync(configPath, JSON.stringify(CONFIG, null, 4), 'utf8');
        console.log('>>> [SISTEMA] Archivo config.json actualizado.');
    } catch (error) {
        console.error('No se pudo guardar la configuración:', error.message);
    }
}

// Carga inicial
loadConfig();

// --- INICIALIZACIÓN DEL CLIENTE ---
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration
    ]
});

// Colecciones para comandos y gestión de módulos
client.commands = new Collection();
const commandsJSON = [];

// --- CARGADOR DINÁMICO DE MÓDULOS ---
const modulesPath = path.join(__dirname, 'modules');

// Crear carpeta de módulos si no existe para evitar errores
if (!fs.existsSync(modulesPath)) {
    fs.mkdirSync(modulesPath);
    console.log('>>> [INFO] Carpeta /modules creada. Por favor añade los archivos de los módulos.');
}

const moduleFiles = fs.readdirSync(modulesPath).filter(file => file.endsWith('.js'));

console.log('--------------------------------------------------');
console.log('>>> [MODULOS] Iniciando carga de componentes...');

for (const file of moduleFiles) {
    try {
        const filePath = path.join(modulesPath, file);
        const module = require(filePath);

        // Verificamos que el módulo tenga la estructura correcta (data y execute)
        if ('data' in module && 'execute' in module) {
            client.commands.set(module.data.name, module);
            commandsJSON.push(module.data.toJSON());
            console.log(`[OK] Módulo cargado: ${file}`);
        } else {
            console.log(`[ERROR] El módulo en ${file} no tiene las propiedades "data" o "execute".`);
        }
    } catch (error) {
        console.error(`[ERROR] No se pudo cargar el módulo ${file}:`, error.message);
    }
}
console.log('--------------------------------------------------');

// --- REGISTRO DE COMANDOS (REST) ---
const rest = new REST({ version: '10' }).setToken(CONFIG.TOKEN);

(async () => {
    try {
        console.log(`>>> [REST] Sincronizando ${commandsJSON.length} comandos...`);
        await rest.put(
            Routes.applicationCommands(CONFIG.CLIENT_ID),
            { body: commandsJSON }
        );
        console.log('>>> [REST] Comandos sincronizados con éxito.');
    } catch (error) {
        console.error('Error en el registro de comandos:', error);
    }
})();

// --- GESTIÓN DE LOGS CENTRALIZADA ---
async function sendLog(guild, embed) {
    if (!CONFIG.LOG_CHANNEL_ID) return;
    try {
        const logChannel = await guild.channels.fetch(CONFIG.LOG_CHANNEL_ID).catch(() => null);
        if (logChannel) {
            await logChannel.send({ embeds: [embed] });
        }
    } catch (err) {
        console.error('Error al enviar log:', err.message);
    }
}

// --- EVENTOS PRINCIPALES ---

client.once(Events.ClientReady, () => {
    console.log(`--------------------------------------------------`);
    console.log(`SISTEMA LISTO: ${client.user.tag}`);
    console.log(`Proyecto World {PW} #5045 activo.`);
    console.log(`--------------------------------------------------`);
    
    // Configurar actividad dinámica
    client.user.setActivity(CONFIG.STRINGS?.ACTIVITY_NAME || 'Global Logs', { 
        type: 3 // Watching
    });
});

/**
 * MANEJO DE INTERACCIONES (COMANDOS, BOTONES, MENÚS)
 */
client.on(Events.InteractionCreate, async (interaction) => {
    
    // 1. Manejo de Comandos Slash
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
            // Pasamos CONFIG y saveConfig para que los módulos puedan usarlos
            await command.execute(interaction, { CONFIG, saveConfig, sendLog });
        } catch (error) {
            console.error(`Error al ejecutar ${interaction.commandName}:`, error);
            const errorMsg = { content: 'Hubo un error al ejecutar este comando.', flags: [MessageFlags.Ephemeral] };
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(errorMsg);
            } else {
                await interaction.reply(errorMsg);
            }
        }
    }

    // 2. Manejo de Componentes (Botones y Menús Desplegables)
    // Buscamos en todos los módulos si alguno sabe manejar esta interacción específica
    for (const [name, module] of client.commands) {
        if (module.handleInteraction) {
            try {
                await module.handleInteraction(interaction, { CONFIG, saveConfig, sendLog });
            } catch (error) {
                // El error 10062 (Unknown Interaction) se ignora para evitar crasheos por latencia
                if (error.code === 10062) return;
                console.error(`Error en handleInteraction de ${name}:`, error);
            }
        }
    }
});

/**
 * AUDITORÍA DE SEGURIDAD (MENSAJES BORRADOS)
 */
client.on(Events.MessageDelete, async (message) => {
    if (!message.guild || message.author?.bot) return;

    const embed = new EmbedBuilder()
        .setTitle('🗑️ Mensaje Eliminado')
        .setColor(CONFIG.COLORS.ERROR)
        .addFields(
            { name: 'Autor', value: `\`${message.author.tag}\` (${message.author.id})`, inline: true },
            { name: 'Canal', value: `${message.channel}`, inline: true },
            { name: 'Contenido', value: message.content || '*Sin contenido de texto (posible imagen o embed)*' }
        )
        .setFooter({ text: `ID Mensaje: ${message.id}` })
        .setTimestamp();

    await sendLog(message.guild, embed);
});

// Manejo de errores globales para que el bot nunca se apague
process.on('unhandledRejection', (reason, promise) => {
    if (reason?.code === 10062) return; // Ignorar expiración de interacción
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

client.login(CONFIG.TOKEN);


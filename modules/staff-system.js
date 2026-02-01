const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, Events } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup-staff')
        .setDescription('Configura el rol administrativo para el sistema')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addRoleOption(o => o.setName('rol').setDescription('Rol que podrá ver y gestionar tickets').setRequired(true)),

    async execute(interaction, { CONFIG, saveConfig }) {
        const role = interaction.options.getRole('rol');
        
        if (!CONFIG.STAFF_ROLES) CONFIG.STAFF_ROLES = [];
        if (!CONFIG.STAFF_ROLES.includes(role.id)) {
            CONFIG.STAFF_ROLES.push(role.id);
            saveConfig();
        }

        const embed = new EmbedBuilder()
            .setTitle('🛡️ Configuración de Staff')
            .setDescription(`El rol **${role.name}** ha sido registrado exitosamente.\nAhora tienen acceso a la gestión de tickets y auditoría.`)
            .setColor(CONFIG.COLORS.SUCCESS)
            .setTimestamp();

        return interaction.reply({ embeds: [embed], ephemeral: true });
    },

    // Función global de auditoría que exportamos
    async sendAudit(guild, embed, CONFIG) {
        if (!CONFIG.LOG_CHANNEL_ID) return;
        const channel = await guild.channels.fetch(CONFIG.LOG_CHANNEL_ID).catch(() => null);
        if (channel) await channel.send({ embeds: [embed] });
    }
};

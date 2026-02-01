const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('staff-setup')
        .setDescription('Configura el rol de staff administrativo')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addRoleOption(o => o.setName('rol').setDescription('Rol de soporte').setRequired(true)),

    async execute(interaction, { CONFIG, saveConfig }) {
        const role = interaction.options.getRole('rol');
        if (!CONFIG.STAFF_ROLES) CONFIG.STAFF_ROLES = [];
        
        if (!CONFIG.STAFF_ROLES.includes(role.id)) {
            CONFIG.STAFF_ROLES.push(role.id);
            saveConfig();
        }

        const embed = new EmbedBuilder()
            .setTitle('Staff Modulo')
            .setDescription(`✅ El rol ${role} ha sido activado para gestionar tickets.`)
            .setColor(CONFIG.COLORS.SUCCESS);

        await interaction.reply({ embeds: [embed], ephemeral: true });
    }
};

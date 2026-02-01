const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('esp-rol')
        .setDescription('Panel de seleccion de roles en Español')
        .addStringOption(o => o.setName('roles').setDescription('Menciona roles (@Rol1 @Rol2)').setRequired(true))
        .addChannelOption(o => o.setName('canal').setDescription('Canal de destino').setRequired(true)),

    async execute(interaction, { CONFIG }) {
        const rolesInput = interaction.options.getString('roles');
        const canal = interaction.options.getChannel('canal');
        const roleIds = rolesInput.match(/\d+/g);

        if (!roleIds) return interaction.reply({ content: '❌ Roles invalidos.', ephemeral: true });

        const options = roleIds.map(id => {
            const role = interaction.guild.roles.cache.get(id);
            return { label: role ? role.name : `ID: ${id}`, value: id };
        });

        const menu = new StringSelectMenuBuilder()
            .setCustomId('menu_roles_esp')
            .setPlaceholder('Selecciona tus roles de interes...')
            .setMinValues(0)
            .setMaxValues(options.length)
            .addOptions(options);

        const embed = new EmbedBuilder()
            .setTitle('Selección de Roles')
            .setDescription('Utiliza el menú de abajo para obtener o quitarte los roles del servidor.')
            .setColor(CONFIG.COLORS.INFO);

        await canal.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(menu)] });
        await interaction.reply({ content: '✅ Panel ESP enviado.', ephemeral: true });
    },

    async handleInteraction(interaction) {
        if (!interaction.isStringSelectMenu() || interaction.customId !== 'menu_roles_esp') return;
        
        await interaction.deferReply({ ephemeral: true });
        const allRoles = interaction.component.options.map(o => o.value);
        const selected = interaction.values;

        for (const id of allRoles) {
            if (selected.includes(id)) {
                await interaction.member.roles.add(id).catch(() => {});
            } else {
                await interaction.member.roles.remove(id).catch(() => {});
            }
        }
        await interaction.editReply('✅ Tus roles en español han sido actualizados.');
    }
};

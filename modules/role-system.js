const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup-roles')
        .setDescription('Crea un panel de auto-roles profesional')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(o => o.setName('idioma').setDescription('Idioma del panel').setRequired(true)
            .addChoices({ name: 'Español', value: 'ESP' }, { name: 'English', value: 'ING' }))
        .addStringOption(o => o.setName('roles').setDescription('Menciona los roles (@Rol1 @Rol2)').setRequired(true))
        .addChannelOption(o => o.setName('canal').setDescription('Canal de destino').setRequired(true)),

    async execute(interaction, { CONFIG }) {
        const lang = interaction.options.getString('idioma');
        const rolesIds = interaction.options.getString('roles').match(/\d+/g);
        const canal = interaction.options.getChannel('canal');

        if (!rolesIds) return interaction.reply({ content: '❌ Menciona los roles correctamente.', ephemeral: true });

        const isEsp = lang === 'ESP';
        const options = rolesIds.map(id => {
            const role = interaction.guild.roles.cache.get(id);
            return {
                label: role ? role.name : `ID: ${id}`,
                value: id,
                description: isEsp ? `Obtén el rol ${role?.name}` : `Get ${role?.name} role`
            };
        });

        const menu = new StringSelectMenuBuilder()
            .setCustomId(`role_selector_${lang}`)
            .setPlaceholder(isEsp ? 'Selecciona tus roles...' : 'Select your roles...')
            .setMinValues(0)
            .setMaxValues(options.length)
            .addOptions(options);

        const embed = new EmbedBuilder()
            .setTitle(isEsp ? '🎭 Asignación de Roles' : '🎭 Role Assignment')
            .setDescription(isEsp ? 'Elige los roles que deseas tener en el servidor.' : 'Choose the roles you want to have in the server.')
            .setColor(CONFIG.COLORS.INFO)
            .setThumbnail(interaction.guild.iconURL());

        await canal.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(menu)] });
        return interaction.reply({ content: '✅ Panel creado con éxito.', ephemeral: true });
    },

    async handleInteraction(interaction) {
        if (!interaction.isStringSelectMenu() || !interaction.customId.startsWith('role_selector_')) return;

        await interaction.deferReply({ ephemeral: true });
        const allRoles = interaction.component.options.map(o => o.value);
        const selected = interaction.values;
        const lang = interaction.customId.split('_')[2];

        try {
            for (const id of allRoles) {
                if (selected.includes(id)) {
                    await interaction.member.roles.add(id).catch(() => {});
                } else {
                    await interaction.member.roles.remove(id).catch(() => {});
                }
            }
            const ok = lang === 'ESP' ? '✅ Roles actualizados.' : '✅ Roles updated.';
            await interaction.editReply(ok);
        } catch (err) {
            await interaction.editReply('❌ Error de permisos.');
        }
    }
};


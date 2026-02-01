const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ing-rol')
        .setDescription('Role selection panel in English')
        .addStringOption(o => o.setName('roles').setDescription('Mention roles (@Role1 @Role2)').setRequired(true))
        .addChannelOption(o => o.setName('canal').setDescription('Target channel').setRequired(true)),

    async execute(interaction, { CONFIG }) {
        const rolesInput = interaction.options.getString('roles');
        const canal = interaction.options.getChannel('canal');
        const roleIds = rolesInput.match(/\d+/g);

        const options = roleIds.map(id => {
            const role = interaction.guild.roles.cache.get(id);
            return { label: role ? role.name : `ID: ${id}`, value: id };
        });

        const menu = new StringSelectMenuBuilder()
            .setCustomId('menu_roles_ing')
            .setPlaceholder('Select your roles...')
            .setMinValues(0)
            .setMaxValues(options.length)
            .addOptions(options);

        const embed = new EmbedBuilder()
            .setTitle('Role Selection')
            .setDescription('Use the menu below to get or remove server roles.')
            .setColor(CONFIG.COLORS.PRIMARY);

        await canal.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(menu)] });
        await interaction.reply({ content: '✅ ING Panel sent.', ephemeral: true });
    },

    async handleInteraction(interaction) {
        if (!interaction.isStringSelectMenu() || interaction.customId !== 'menu_roles_ing') return;
        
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
        await interaction.editReply('✅ Your English roles have been updated.');
    }
};
